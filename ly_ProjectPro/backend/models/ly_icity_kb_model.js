/**
 * 姓名：刘悦 | 学号：24002120220
 * 时间：2026-11-30 | 大模型：GLM-5.3-Flash
 * 功能名称：iCity 知识库数据模型（RAG 问答）
 * 功能说明：iCity 智慧城市软件的专属知识库，独立数据表
 *           （ly_icity_kb_files / ly_icity_kb_chunks）；
 *           文件解析 / 分块 / 分词复用 ly_kb_model 的通用实现；
 *           提问时关键词评分检索 + 七牛大模型生成答案（限定 iCity 客服人设），
 *           发送与返回的大模型数据输出到服务端控制台
 */
const ly_pool = require('../config/ly_db');

// 从 .env 读取七牛客服大模型配置（与在线客服共用同一服务）
const ly_api_key = process.env.QINIU_CUSTOMER_SERVICE_API_KEY;
const ly_base_url = (process.env.QINIU_CUSTOMER_SERVICE_BASE_URL || 'https://api.qnaigc.com/v1').replace(/\/$/, '');
const ly_model = process.env.QINIU_CUSTOMER_SERVICE_MODEL || 'qiniu/conatus-free';
const { ly_is_rate_limit, ly_fallback_chat } = require('./ly_ai_fallback');

const LY_TOP_K = 4; // 检索返回的最相关块数

// 功能：简单中英文分词（中文长词再切 2-gram，英文取连续字母数字）
function ly_tokenize(ly_text) {
  const ly_raw = ly_text.toLowerCase().match(/[\u4e00-\u9fa5]+|[a-z0-9]+/g) || [];
  const ly_tokens = [];
  for (const ly_seg of ly_raw) {
    if (/^[\u4e00-\u9fa5]+$/.test(ly_seg)) {
      if (ly_seg.length <= 2) {
        ly_tokens.push(ly_seg);
      } else {
        // 中文按 2 字滑窗切词
        for (let i = 0; i + 2 <= ly_seg.length; i++) {
          ly_tokens.push(ly_seg.slice(i, i + 2));
        }
      }
    } else {
      ly_tokens.push(ly_seg);
    }
  }
  return ly_tokens;
}

// iCity 知识库问答系统提示词
const LY_ICITY_KB_PROMPT =
  '你是"iCity 智慧城市服务软件"的知识库问答助手"小i"。请仅依据用户提供的知识库片段回答问题，' +
  '使用简体中文，语气亲切专业；若知识库片段不足以回答，请明确说明"知识库中没有相关内容"，' +
  '并建议用户通过 iCity"我的-帮助与反馈"联系人工客服。';

// 功能：保存文件记录与全部分块到 iCity 知识库表，返回 { fileId, chunkCount }
async function ly_icity_save_kb_file(ly_meta, ly_chunks) {
  const ly_conn = await ly_pool.getConnection();
  try {
    await ly_conn.beginTransaction();
    const [ly_file_result] = await ly_conn.query(
      'INSERT INTO ly_icity_kb_files (file_name, file_size, file_type, file_path, chunk_count) VALUES (?, ?, ?, ?, ?)',
      [ly_meta.ly_file_name, ly_meta.ly_file_size, ly_meta.ly_file_type, ly_meta.ly_file_path, ly_chunks.length]
    );
    const ly_file_id = ly_file_result.insertId;
    for (let i = 0; i < ly_chunks.length; i++) {
      await ly_conn.query(
        'INSERT INTO ly_icity_kb_chunks (file_id, chunk_index, content) VALUES (?, ?, ?)',
        [ly_file_id, i + 1, ly_chunks[i]]
      );
    }
    await ly_conn.commit();
    return { ly_file_id: ly_file_id, ly_chunk_count: ly_chunks.length };
  } catch (ly_err) {
    await ly_conn.rollback();
    throw ly_err;
  } finally {
    ly_conn.release();
  }
}

// 功能：查询 iCity 知识库全部文件（按上传时间倒序）
async function ly_icity_get_all_files() {
  const [ly_rows] = await ly_pool.query(
    'SELECT id, file_name, file_size, file_type, chunk_count, create_time FROM ly_icity_kb_files ORDER BY id DESC'
  );
  return ly_rows;
}

// 功能：删除 iCity 知识库文件及其全部分块，返回磁盘路径供调用方删除物理文件
async function ly_icity_delete_kb_file(ly_file_id) {
  const ly_conn = await ly_pool.getConnection();
  try {
    await ly_conn.beginTransaction();
    const [ly_files] = await ly_conn.query('SELECT file_path FROM ly_icity_kb_files WHERE id = ? FOR UPDATE', [ly_file_id]);
    if (ly_files.length === 0) {
      await ly_conn.rollback();
      return null;
    }
    await ly_conn.query('DELETE FROM ly_icity_kb_chunks WHERE file_id = ?', [ly_file_id]);
    await ly_conn.query('DELETE FROM ly_icity_kb_files WHERE id = ?', [ly_file_id]);
    await ly_conn.commit();
    return ly_files[0].file_path;
  } catch (ly_err) {
    await ly_conn.rollback();
    throw ly_err;
  } finally {
    ly_conn.release();
  }
}

// 功能：关键词评分检索 iCity 知识库分块，返回最相关的 LY_TOP_K 块（含文件名）
async function ly_icity_search_chunks(ly_question) {
  const ly_query_tokens = ly_tokenize(ly_question);
  if (ly_query_tokens.length === 0) { return []; }
  const [ly_rows] = await ly_pool.query(
    'SELECT c.id, c.content, c.chunk_index, f.file_name FROM ly_icity_kb_chunks c JOIN ly_icity_kb_files f ON c.file_id = f.id'
  );
  // 对每个分块统计查询词命中：命中不同词数 * 3 + 命中总次数
  const ly_scored = [];
  for (const ly_row of ly_rows) {
    const ly_content_lower = ly_row.content.toLowerCase();
    const ly_hit_tokens = new Set();
    let ly_hit_total = 0;
    for (const ly_token of ly_query_tokens) {
      let ly_idx = ly_content_lower.indexOf(ly_token);
      let ly_count = 0;
      while (ly_idx !== -1) {
        ly_count++;
        ly_idx = ly_content_lower.indexOf(ly_token, ly_idx + ly_token.length);
      }
      if (ly_count > 0) {
        ly_hit_tokens.add(ly_token);
        ly_hit_total += ly_count;
      }
    }
    const ly_score = ly_hit_tokens.size * 3 + ly_hit_total;
    if (ly_score > 0) {
      ly_scored.push({ ly_content: ly_row.content, ly_chunk_index: ly_row.chunk_index, ly_file_name: ly_row.file_name, ly_score: ly_score });
    }
  }
  ly_scored.sort((a, b) => b.ly_score - a.ly_score);
  return ly_scored.slice(0, LY_TOP_K);
}

// 功能：iCity 知识库 RAG 问答主流程——检索相关分块 → 拼提示词 → 调用大模型 → 返回答案与引用来源
async function ly_icity_ask(ly_question) {
  if (!ly_api_key) {
    throw new Error('未配置 API Key（请检查 backend/.env 的 QINIU_CUSTOMER_SERVICE_API_KEY）');
  }

  // 第 1 步：检索 iCity 知识库
  const ly_related = await ly_icity_search_chunks(ly_question);

  // 第 2 步：组装提示词（检索到内容时限定模型依据知识库回答）
  const ly_messages = [
    { role: 'system', content: LY_ICITY_KB_PROMPT }
  ];
  if (ly_related.length > 0) {
    const ly_context = ly_related
      .map((ly_item, i) => '[片段' + (i + 1) + '｜来源：' + ly_item.ly_file_name + '｜块' + ly_item.ly_chunk_index + ']\n' + ly_item.ly_content)
      .join('\n\n');
    ly_messages.push({ role: 'user', content: '知识库片段：\n' + ly_context + '\n\n用户问题：' + ly_question });
  } else {
    ly_messages.push({ role: 'user', content: '知识库中未检索到与问题相关的内容，请直接告知用户知识库中没有相关内容，并建议联系人工客服。\n\n用户问题：' + ly_question });
  }

  // 第 3 步：输出将要发送给大模型的完整数据（控制台）
  console.log('========== [iCity 知识库] 发送给大模型的数据 ==========');
  console.log('接口地址：' + ly_base_url + '/chat/completions');
  console.log('模型：' + ly_model);
  console.log('命中的知识库块数：' + ly_related.length);
  console.log(JSON.stringify({ model: ly_model, messages: ly_messages }, null, 2));

  // 第 4 步：调用大模型（OpenAI 兼容格式）
  const ly_res = await fetch(ly_base_url + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + ly_api_key
    },
    body: JSON.stringify({ model: ly_model, messages: ly_messages, temperature: 0.5, max_tokens: 1024 })
  });
  const ly_data = await ly_res.json();
  if (!ly_res.ok) {
    // 七牛限流时自动改用硅基流动兜底（相同对话内容与人设）
    if (ly_is_rate_limit(ly_res.status, ly_data)) {
      const ly_fb_reply = await ly_fallback_chat(ly_messages);
      return {
        ly_reply: ly_fb_reply.ly_reply,
        ly_llm_model: process.env.SILICONFLOW_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
        ly_llm_request: ly_messages,
        ly_llm_response: ly_fb_reply.ly_raw,
        ly_sources: ly_related.map((ly_item) => ({
          ly_file_name: ly_item.ly_file_name,
          ly_chunk_index: ly_item.ly_chunk_index,
          ly_content: ly_item.ly_content.length > 200 ? ly_item.ly_content.slice(0, 200) + '……' : ly_item.ly_content
        }))
      };
    }
    throw new Error(ly_data.error && ly_data.error.message || ('大模型接口返回 HTTP ' + ly_res.status));
  }

  // 第 5 步：输出大模型返回的完整数据（控制台）
  console.log('========== [iCity 知识库] 大模型返回的数据 ==========');
  console.log(JSON.stringify(ly_data, null, 2));

  const ly_reply = ly_data.choices && ly_data.choices[0] && ly_data.choices[0].message && ly_data.choices[0].message.content;
  if (!ly_reply) {
    throw new Error('大模型未返回回复内容');
  }
  return {
    ly_reply: ly_reply,
    ly_llm_model: ly_model,
    ly_llm_request: ly_messages,
    ly_llm_response: ly_data,
    ly_sources: ly_related.map((ly_item) => ({
      ly_file_name: ly_item.ly_file_name,
      ly_chunk_index: ly_item.ly_chunk_index,
      ly_content: ly_item.ly_content.length > 200 ? ly_item.ly_content.slice(0, 200) + '……' : ly_item.ly_content
    }))
  };
}

module.exports = { ly_icity_save_kb_file, ly_icity_get_all_files, ly_icity_delete_kb_file, ly_icity_ask };

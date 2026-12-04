/**
 * 姓名：刘悦 | 学号：24002120220
 * 时间：2026-11-30 | 大模型：GLM-5.3-Flash
 * 功能名称：iCity 知识库页脚本
 * 功能说明：对接 /api/icity_kb/* 接口实现文件上传（点击/拖拽）、
 *           文件列表与删除、基于知识库的 RAG 问答（附引用来源）；
 *           服务器返回的数据和错误信息输出到浏览器控制台
 */

// 接口地址
const LY_API_UPLOAD = '/api/icity_kb/upload';
const LY_API_FILES = '/api/icity_kb/files';
const LY_API_ASK = '/api/icity_kb/ask';

// 获取页面元素
const ly_drop_zone = document.getElementById('ly_drop_zone');
const ly_file_input = document.getElementById('ly_file_input');
const ly_upload_tip = document.getElementById('ly_upload_tip');
const ly_file_list = document.getElementById('ly_file_list');
const ly_chat_box = document.getElementById('ly_chat_box');
const ly_input = document.getElementById('ly_input');
const ly_send_btn = document.getElementById('ly_send_btn');

// 功能：显示上传结果提示条（ly_ok 为 true 绿色成功 / false 红色失败）
function ly_show_upload_tip(ly_ok, ly_text) {
  ly_upload_tip.textContent = ly_text;
  ly_upload_tip.className = 'ly_tip ' + (ly_ok ? 'ly_tip_success' : 'ly_tip_error');
  ly_upload_tip.style.display = 'block';
  if (ly_ok) { console.log('iCity 知识库上传成功：' + ly_text); }
  else { console.error('iCity 知识库上传失败：' + ly_text); }
}

// 功能：加载知识库文件列表并渲染（含删除按钮）
async function ly_load_files() {
  try {
    const ly_res = await fetch(LY_API_FILES);
    const ly_data = await ly_res.json();
    console.log('文件列表接口返回：', ly_data);
    if (ly_data.code !== 0) {
      ly_file_list.innerHTML = '<p class="ly_file_empty">文件列表加载失败：' + ly_data.msg + '</p>';
      return;
    }
    if (!ly_data.data.length) {
      ly_file_list.innerHTML = '<p class="ly_file_empty">知识库暂无文件，请先上传文档</p>';
      return;
    }
    ly_file_list.innerHTML = '';
    ly_data.data.forEach(function (ly_f) {
      const ly_item = document.createElement('div');
      ly_item.className = 'ly_file_item';
      const ly_size_kb = (ly_f.file_size / 1024).toFixed(1);
      ly_item.innerHTML =
        '<span class="ly_file_icon">📄</span>' +
        '<div class="ly_file_info">' +
          '<div class="ly_file_name">' + ly_f.file_name + '</div>' +
          '<div class="ly_file_meta">' + ly_f.file_type.toUpperCase() + ' · ' + ly_size_kb + ' KB · ' + ly_f.chunk_count + ' 个分块 · ' + String(ly_f.create_time).replace('T', ' ').slice(0, 19) + '</div>' +
        '</div>';
      const ly_del = document.createElement('button');
      ly_del.className = 'ly_file_del';
      ly_del.type = 'button';
      ly_del.textContent = '删除';
      ly_del.addEventListener('click', function () { ly_delete_file(ly_f.id, ly_f.file_name); });
      ly_item.appendChild(ly_del);
      ly_file_list.appendChild(ly_item);
    });
  } catch (ly_err) {
    console.error('文件列表加载异常：', ly_err.message);
    ly_file_list.innerHTML = '<p class="ly_file_empty">文件列表加载异常：' + ly_err.message + '</p>';
  }
}

// 功能：删除知识库文件并刷新列表
async function ly_delete_file(ly_id, ly_name) {
  if (!confirm('确定删除知识库文件「' + ly_name + '」吗？')) return;
  try {
    const ly_res = await fetch(LY_API_FILES + '/' + ly_id, { method: 'DELETE' });
    const ly_data = await ly_res.json();
    console.log('删除接口返回：', ly_data);
    if (ly_data.code === 0) {
      ly_show_upload_tip(true, '文件「' + ly_name + '」已删除');
    } else {
      ly_show_upload_tip(false, '删除失败：' + ly_data.msg);
    }
    ly_load_files();
  } catch (ly_err) {
    console.error('删除文件异常：', ly_err.message);
    ly_show_upload_tip(false, '删除异常：' + ly_err.message);
  }
}

// 功能：上传文件（FormData 方式）并刷新列表
async function ly_upload_file(ly_file) {
  ly_show_upload_tip(true, '正在上传并解析「' + ly_file.name + '」...');
  try {
    const ly_form = new FormData();
    ly_form.append('file', ly_file);
    const ly_res = await fetch(LY_API_UPLOAD, { method: 'POST', body: ly_form });
    const ly_data = await ly_res.json();
    console.log('上传接口返回：', ly_data);
    if (ly_data.code === 0) {
      ly_show_upload_tip(true, '上传成功：「' + ly_data.data.ly_file_name + '」已解析为 ' + ly_data.data.ly_chunk_count + ' 个知识块');
    } else {
      ly_show_upload_tip(false, ly_data.msg || '上传失败');
    }
    ly_load_files();
  } catch (ly_err) {
    console.error('上传异常：', ly_err.message);
    ly_show_upload_tip(false, '上传异常：' + ly_err.message);
  }
}

// 功能：向上方追加消息气泡（ly_who 为 'user' / 'ai'），返回气泡元素供后续填充
function ly_add_msg(ly_who, ly_text) {
  const ly_div = document.createElement('div');
  ly_div.className = 'ly_msg ' + (ly_who === 'user' ? 'ly_msg_user' : 'ly_msg_ai');
  const ly_bubble = document.createElement('div');
  ly_bubble.className = 'ly_bubble';
  ly_bubble.textContent = ly_text;
  ly_div.appendChild(ly_bubble);
  ly_chat_box.appendChild(ly_div);
  ly_chat_box.scrollTop = ly_chat_box.scrollHeight;
  return ly_bubble;
}

// 功能：RAG 问答——发送问题到 /api/icity_kb/ask，渲染答案与引用来源
async function ly_ask(ly_text) {
  const ly_question = (ly_text !== undefined ? ly_text : ly_input.value).trim();
  if (!ly_question) return;
  if (ly_text === undefined) ly_input.value = '';

  ly_add_msg('user', ly_question);
  ly_set_loading(true);
  const ly_ai_bubble = ly_add_msg('ai', '');
  ly_ai_bubble.innerHTML = '<span class="ly_typing"><i></i><i></i><i></i></span>';

  try {
    console.log('发送给后端的数据：', JSON.stringify({ ly_question: ly_question }));
    const ly_res = await fetch(LY_API_ASK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ly_question: ly_question })
    });
    const ly_data = await ly_res.json();
    console.log('后端返回的数据：', ly_data);

    if (ly_data.code === 0) {
      // 答案正文
      ly_ai_bubble.textContent = ly_data.data.ly_reply;
      // 按参考格式输出发送给大模型的完整提示词、本次调用模型、完整回答与来源标注
      console.log('【iCity知识库】发送给大模型的完整提示词：' + JSON.stringify(ly_data.data.ly_llm_request || [], null, 2));
      console.log('【iCity知识库】本次调用模型：' + (ly_data.data.ly_llm_model || '未知'));
      console.log('【iCity知识库】接收到大模型的回答（完整内容）：\n' + ly_data.data.ly_reply);
      (ly_data.data.ly_sources || []).forEach(function (ly_s) {
        console.log('【来源：' + ly_s.ly_file_name + '｜块' + ly_s.ly_chunk_index + '】' + ly_s.ly_content);
      });
      // 引用来源小卡
      const ly_sources = ly_data.data.ly_sources || [];
      if (ly_sources.length) {
        const ly_card = document.createElement('div');
        ly_card.className = 'ly_source_card';
        ly_card.innerHTML = '<p class="ly_source_title">📎 引用来源（' + ly_sources.length + ' 个知识块）</p>';
        ly_sources.forEach(function (ly_s) {
          const ly_item = document.createElement('p');
          ly_item.className = 'ly_source_item';
          ly_item.textContent = '《' + ly_s.ly_file_name + '》块' + ly_s.ly_chunk_index + '：' + ly_s.ly_content;
          ly_card.appendChild(ly_item);
        });
        ly_ai_bubble.appendChild(ly_card);
      }
    } else {
      ly_ai_bubble.textContent = '（问答失败）';
      console.error('iCity 知识库问答失败：' + ly_data.msg);
      ly_ai_bubble.textContent = '问答失败：' + ly_data.msg;
    }
  } catch (ly_err) {
    console.error('iCity 知识库问答异常：', ly_err.message);
    ly_ai_bubble.textContent = '网络异常：' + ly_err.message;
  } finally {
    ly_set_loading(false);
    ly_chat_box.scrollTop = ly_chat_box.scrollHeight;
  }
}

// 功能：切换问答进行中状态（禁用按钮与输入框）
function ly_set_loading(ly_loading) {
  ly_send_btn.disabled = ly_loading;
  ly_input.disabled = ly_loading;
}

// 绑定上传事件：点击选择文件
ly_drop_zone.addEventListener('click', function () { ly_file_input.click(); });
ly_file_input.addEventListener('change', function () {
  if (ly_file_input.files.length) { ly_upload_file(ly_file_input.files[0]); ly_file_input.value = ''; }
});
// 绑定拖拽上传
ly_drop_zone.addEventListener('dragover', function (ly_e) { ly_e.preventDefault(); ly_drop_zone.classList.add('ly_dragging'); });
ly_drop_zone.addEventListener('dragleave', function () { ly_drop_zone.classList.remove('ly_dragging'); });
ly_drop_zone.addEventListener('drop', function (ly_e) {
  ly_e.preventDefault();
  ly_drop_zone.classList.remove('ly_dragging');
  if (ly_e.dataTransfer.files.length) { ly_upload_file(ly_e.dataTransfer.files[0]); }
});
// 绑定问答事件
ly_send_btn.addEventListener('click', function () { ly_ask(); });
ly_input.addEventListener('keydown', function (ly_e) {
  if (ly_e.key === 'Enter' && !ly_e.shiftKey) {
    ly_e.preventDefault();
    ly_ask();
  }
});
Array.from(document.querySelectorAll('.ly_quick_btn')).forEach(function (ly_btn) {
  ly_btn.addEventListener('click', function () { ly_ask(ly_btn.textContent); });
});

// 页面加载即拉取文件列表
ly_load_files();

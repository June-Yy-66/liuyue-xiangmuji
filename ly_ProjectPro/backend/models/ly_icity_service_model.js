/**
 * 姓名：刘悦 | 学号：24002120220
 * 时间：2026-11-30 | 大模型：GLM-5.3-Flash
 * 功能名称：iCity 在线客服数据模型
 * 功能说明：封装七牛（Qiniu）大模型对话接口调用（OpenAI 兼容格式），
 *           系统人设为 iCity 智慧城市服务软件的在线客服"小i"。
 *           API Key、接口地址、模型名均从 .env 的 QINIU_ 前缀变量读取，不出现在代码中
 */

// 从 .env 读取七牛在线客服配置
const ly_api_key = process.env.QINIU_CUSTOMER_SERVICE_API_KEY;
const ly_base_url = (process.env.QINIU_CUSTOMER_SERVICE_BASE_URL || 'https://api.qnaigc.com/v1').replace(/\/$/, '');
const ly_model = process.env.QINIU_CUSTOMER_SERVICE_MODEL || 'qiniu/conatus-free';
const { ly_is_rate_limit, ly_fallback_chat } = require('./ly_ai_fallback');

// iCity 客服系统提示词：限定客服身份与软件功能范围
const ly_icity_system_prompt =
  '你是"iCity 智慧城市服务软件"的在线客服"小i"。iCity 是一款智慧城市服务软件，' +
  '核心功能包括：城市资讯浏览、交通出行与公交地铁查询、便民服务（水电燃气生活缴费、政务办理预约）、' +
  '汽车导航、城市活动日历以及内置小游戏模块。' +
  '你的职责：1）用简体中文回答，语气亲切专业，以客服身份解答；' +
  '2）熟悉 iCity 软件的各项功能，能介绍功能用法、引导用户操作、解答使用问题；' +
  '3）无法确定的信息建议用户通过"我的-帮助与反馈"联系人工客服；' +
  '4）回答保持简洁，必要时分点说明。';

// 功能：调用七牛对话接口，返回 iCity 客服回复文本
// 参数：ly_message 本次用户消息；ly_history 历史对话数组 [{ ly_role, ly_content }]
async function ly_icity_service_chat(ly_message, ly_history) {
  // 校验 API Key 是否已配置
  if (!ly_api_key) {
    throw new Error('未配置 API Key（请检查 backend/.env 的 QINIU_CUSTOMER_SERVICE_API_KEY）');
  }

  // 组装对话历史：iCity 客服系统提示 + 上下文（最多保留 10 条历史）+ 本次消息
  const ly_messages = [
    { role: 'system', content: ly_icity_system_prompt }
  ].concat(
    ly_history.slice(-10).map((ly_item) => ({
      role: ly_item.ly_role === 'assistant' ? 'assistant' : 'user',
      content: String(ly_item.ly_content || '')
    }))
  ).concat([
    { role: 'user', content: ly_message }
  ]);

  // 控制台输出发送给大模型的数据
  console.log('========== [iCity 在线客服] 发送给大模型的数据 ==========');
  console.log('接口地址：' + ly_base_url + '/chat/completions');
  console.log('模型：' + ly_model);
  console.log(JSON.stringify(ly_messages, null, 2));

  // 调用七牛 chat/completions 接口（OpenAI 兼容格式）
  const ly_res = await fetch(ly_base_url + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + ly_api_key
    },
    body: JSON.stringify({
      model: ly_model,
      messages: ly_messages,
      temperature: 0.7,
      max_tokens: 1024
    })
  });

  // 解析响应
  const ly_data = await ly_res.json();

  // 控制台输出大模型返回的数据
  console.log('========== [iCity 在线客服] 大模型返回的数据 ==========');
  console.log(JSON.stringify(ly_data, null, 2));

  // 接口异常时解析错误信息并抛出（七牛限流时自动改用硅基流动兜底）
  if (!ly_res.ok) {
    if (ly_is_rate_limit(ly_res.status, ly_data)) {
      const ly_fb = await ly_fallback_chat(ly_messages);
      return { ly_reply: ly_fb.ly_reply, ly_llm_model: process.env.SILICONFLOW_MODEL || 'Qwen/Qwen2.5-7B-Instruct', ly_llm_request: ly_messages, ly_llm_response: ly_fb.ly_raw };
    }
    throw new Error(ly_data.error && ly_data.error.message || ('七牛接口返回 HTTP ' + ly_res.status));
  }
  const ly_reply = ly_data.choices && ly_data.choices[0] && ly_data.choices[0].message && ly_data.choices[0].message.content;
  if (!ly_reply) {
    throw new Error('大模型未返回回复内容');
  }
  // 返回回复文本 + 实际调用模型 + 发送给大模型的完整提示词 + 大模型原始响应（供前端浏览器控制台观察）
  return { ly_reply: ly_reply, ly_llm_model: ly_model, ly_llm_request: ly_messages, ly_llm_response: ly_data };
}

module.exports = { ly_icity_service_chat };

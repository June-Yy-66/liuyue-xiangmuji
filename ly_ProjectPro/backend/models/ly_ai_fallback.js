/**
 * 姓名：刘悦 | 学号：24002120220
 * 时间：2026-11-30 | 大模型：GLM-5.3-Flash
 * 功能名称：七牛限流兜底助手
 * 功能说明：七牛免费模型（qiniu/conatus-free）触发 429 限流时，
 *           自动改用硅基流动模型以完全相同的对话内容与人设完成本次回答，
 *           保证对话服务不中断；兜底的发送/返回数据同样输出到服务端控制台。
 *           API Key 等配置均从 .env 读取，不出现在代码中
 */

// 从 .env 读取硅基流动配置
const ly_sf_key = process.env.SILICONFLOW_API_KEY;
const ly_sf_base = (process.env.SILICONFLOW_BASE_URL || 'https://api.siliconflow.cn/v1').replace(/\/$/, '');
const ly_sf_model = process.env.SILICONFLOW_MODEL || 'Qwen/Qwen2.5-7B-Instruct';

// 功能：判断大模型接口错误是否为限流（HTTP 429 或错误信息含 Too many requests）
function ly_is_rate_limit(ly_status, ly_data) {
  const ly_msg = String((ly_data && (ly_data.error && ly_data.error.message || ly_data.message)) || '').toLowerCase();
  return ly_status === 429 || ly_msg.includes('too many requests');
}

// 功能：硅基流动兜底调用（OpenAI 兼容格式），ly_messages 为完整对话消息数组
async function ly_fallback_chat(ly_messages) {
  if (!ly_sf_key) {
    throw new Error('七牛限流且未配置硅基流动兜底（请检查 backend/.env 的 SILICONFLOW_API_KEY）');
  }
  console.log('========== [限流兜底] 七牛免费模型限流，自动切换硅基流动模型：' + ly_sf_model + ' ==========');

  const ly_res = await fetch(ly_sf_base + '/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + ly_sf_key
    },
    body: JSON.stringify({ model: ly_sf_model, messages: ly_messages, temperature: 0.7, max_tokens: 1024 })
  });
  const ly_data = await ly_res.json();

  console.log('========== [限流兜底] 硅基流动返回的数据 ==========');
  console.log(JSON.stringify(ly_data, null, 2));

  if (!ly_res.ok) {
    throw new Error(ly_data.message || ('硅基流动兜底接口返回 HTTP ' + ly_res.status));
  }
  const ly_reply = ly_data.choices && ly_data.choices[0] && ly_data.choices[0].message && ly_data.choices[0].message.content;
  if (!ly_reply) {
    throw new Error('兜底模型未返回回复内容');
  }
  // 返回回复文本与原始响应（供调用方输出到浏览器控制台观察）
  return { ly_reply: ly_reply, ly_raw: ly_data };
}

module.exports = { ly_is_rate_limit, ly_fallback_chat };

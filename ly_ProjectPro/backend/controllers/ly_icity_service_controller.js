/**
 * 姓名：刘悦 | 学号：24002120220
 * 时间：2026-11-30 | 大模型：GLM-5.3-Flash
 * 功能名称：iCity 在线客服控制器
 * 功能说明：接收前端 iCity 客服消息，调用七牛大模型接口生成回复
 *           （发送/返回数据已在 model 层输出到服务端控制台）。
 *           统一返回 JSON 格式 { code, msg, data }，code=0 成功，非 0 失败
 */
const { ly_icity_service_chat } = require('../models/ly_icity_service_model');

// 功能：处理 iCity 客服聊天请求（POST /api/icity/service）
async function ly_post_icity_service(req, res) {
  const ly_message = (req.body && req.body.ly_message || '').trim();
  const ly_history = Array.isArray(req.body && req.body.ly_history) ? req.body.ly_history : [];

  // 参数校验：消息不能为空
  if (!ly_message) {
    return res.json({ code: 1, msg: '聊天内容不能为空', data: null });
  }

  try {
    const ly_result = await ly_icity_service_chat(ly_message, ly_history);
    // data 中包含回复文本、发送给大模型的完整提示词、大模型原始响应（前端控制台观察用）
    res.json({ code: 0, msg: '回复成功', data: ly_result });
  } catch (ly_err) {
    // 大模型调用失败：把错误原因返回给前端
    console.error('iCity 在线客服接口异常：', ly_err.message);
    res.json({ code: 1, msg: 'iCity 客服回复失败：' + ly_err.message, data: null });
  }
}

module.exports = { ly_post_icity_service };

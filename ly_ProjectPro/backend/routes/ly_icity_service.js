/**
 * 姓名：刘悦 | 学号：24002120220
 * 时间：2026-11-30 | 大模型：GLM-5.3-Flash
 * 功能名称：iCity 在线客服路由
 * 功能说明：挂载 iCity 在线客服聊天接口，实际处理逻辑在 controllers/ 中
 */
const express = require('express');
const { ly_post_icity_service } = require('../controllers/ly_icity_service_controller');

const ly_router = express.Router();

// iCity 在线客服接口：POST /api/icity/service（请求体 { ly_message, ly_history }）
ly_router.post('/service', ly_post_icity_service);

module.exports = ly_router;

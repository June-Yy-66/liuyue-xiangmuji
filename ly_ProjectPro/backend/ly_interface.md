# 接口记录（追加写入，禁止覆盖）

## 接口：数据库连接测试

- 接口路径：/api/database/connect
- HTTP 方法：POST
- 请求参数（JSON Body）：
  - ly_username（string，必填）：MySQL 用户名，例：root
  - ly_password（string，必填）：MySQL 密码，例：liuyue051230
  - 请求示例：`POST /api/database/connect` Body：`{ "ly_username": "root", "ly_password": "liuyue051230" }`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "数据库连接成功", "data": { "ly_mysql_version": "8.0.36" } }`
  - 失败（密码错误/服务未启动等）：`{ "code": 1, "msg": "数据库连接失败：Access denied for user 'root'@'localhost'", "data": null }`
- 修改时间：2026-11-20

## 接口：科技新闻列表

- 接口路径：/api/news/list
- HTTP 方法：GET
- 请求参数：无
  - 请求示例：`GET /api/news/list`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "查询成功", "data": [ { "ly_id": 1, "ly_title": "国产大模型推理能力再突破，多模态交互进入实用阶段", "ly_source": "科技日报", "ly_category": "人工智能", "ly_summary": "国内研发团队发布新一代大模型……", "ly_publish_time": "2026-11-19T01:30:00.000Z" } ] }`
  - 失败（数据库异常等）：`{ "code": 1, "msg": "查询新闻列表失败：<错误原因>", "data": null }`
- 数据来源：MySQL 数据库 ly_project_db 的 ly_news 表（按发布时间倒序）
- 修改时间：2026-11-20

## 接口：科技新闻列表（修改：路径由 /api/news/list 调整为 /api/news）

- 接口路径：/api/news
- HTTP 方法：GET
- 请求参数：无
  - 请求示例：`GET /api/news`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "查询成功", "data": [ { "id": 1, "title": "国产大模型推理能力再突破，多模态交互进入实用阶段", "summary": "国内研发团队发布新一代大模型……", "content": "11月19日，国内研发团队正式发布新一代大模型……", "source": "科技日报", "publish_time": "2026-11-19T01:30:00.000Z", "cover_img": "https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=..." } ] }`
  - 失败（数据库异常等）：`{ "code": 1, "msg": "查询新闻列表失败：<错误原因>", "data": null }`
- 数据来源：MySQL 数据库 ly_project_db 的 ly_news 表（字段：id、title、summary、content、source、publish_time、cover_img，按发布时间倒序）
- 修改时间：2026-11-20

## 接口：图文列表

- 接口路径：/api/photos
- HTTP 方法：GET
- 请求参数：无
  - 请求示例：`GET /api/photos`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "查询成功", "data": [ { "id": 1, "title": "未来城市夜景", "description": "霓虹与流光交织的都市夜景……", "image_url": "https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=...", "publish_time": "2026-11-20T02:00:00.000Z" } ] }`
  - 失败（数据库异常等）：`{ "code": 1, "msg": "查询图文列表失败：<错误原因>", "data": null }`
- 数据来源：MySQL 数据库 ly_project_db 的 ly_photos 表（字段：id、title、description、image_url、publish_time，按发布时间倒序）
- 修改时间：2026-11-20

## 接口：图库图文列表

- 接口路径：/api/gallery
- HTTP 方法：GET
- 请求参数：无
  - 请求示例：`GET /api/gallery`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "查询成功", "data": [ { "id": 1, "title": "量子计算机房探秘", "description": "稀释制冷机层层环绕……", "img_url": "https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=...", "category": "科技", "create_time": "2026-11-20T01:00:00.000Z" } ] }`
  - 失败（数据库异常等）：`{ "code": 1, "msg": "查询图文数据失败：<错误原因>", "data": null }`
- 数据来源：MySQL 数据库 ly_project_db 的 ly_gallery 表（字段：id、title、description、img_url、category、create_time，按创建时间倒序）
- 修改时间：2026-11-20

## 接口：AI 聊天

- 接口路径：/api/ai/chat
- HTTP 方法：POST
- 请求参数（JSON 请求体）：
  - `ly_message`（string，必填）：本次用户消息
  - `ly_history`（array，选填）：历史对话上下文，元素 `{ "ly_role": "user" | "assistant", "ly_content": "..." }`，后端最多保留 10 条
  - 请求示例：`{ "ly_message": "你好，介绍一下你自己", "ly_history": [{ "ly_role": "user", "ly_content": "你好" }, { "ly_role": "assistant", "ly_content": "你好！我是 AI 助手。" }] }`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "回复成功", "data": { "ly_reply": "你好！我是刘悦课程作业项目中的 AI 助手……" } }`
  - 失败（参数缺失 / Key 无效 / 大模型异常等）：`{ "code": 1, "msg": "AI 回复失败：<错误原因>", "data": null }`
- 数据来源：硅基流动（SiliconFlow）大模型接口 `https://api.siliconflow.cn/v1/chat/completions`，模型 Qwen/Qwen2.5-7B-Instruct；API Key 存于 backend/.env（SILICONFLOW_API_KEY），不下发到浏览器
- 修改时间：2026-11-25

## 接口：在线客服对话

- 接口路径：/api/customer_service/chat
- HTTP 方法：POST
- 请求参数（JSON 请求体）：
  - `ly_message`（string，必填）：本次咨询内容
  - `ly_history`（array，选填）：历史对话上下文，元素 `{ "ly_role": "user" | "assistant", "ly_content": "..." }`，后端最多保留 10 条
  - 请求示例：`{ "ly_message": "这个网站有哪些页面？", "ly_history": [] }`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "回复成功", "data": { "ly_reply": "您好，本网站目前有首页、数据库连接、科技新闻、图文列表、图库、AI 聊天和在线客服页面……" } }`
  - 失败（参数缺失 / Key 无效 / 大模型异常等）：`{ "code": 1, "msg": "客服回复失败：<错误原因>", "data": null }`
- 数据来源：七牛在线客服大模型接口 `https://api.qnaigc.com/v1/chat/completions`（OpenAI 兼容格式），模型 qiniu/conatus-free；API Key 存于 backend/.env（QINIU_CUSTOMER_SERVICE_API_KEY），不下发到浏览器
- 修改时间：2026-11-25

## 接口：知识库文件上传解析

- 接口路径：/api/kb/upload
- HTTP 方法：POST（multipart/form-data）
- 请求参数：
  - `file`（file，必填）：文档文件，支持 .txt / .md / .pdf / .doc / .docx / .pptx / .ppt（.ppt 老格式不支持解析会提示另存为 .pptx），10MB 以内
  - 请求示例：表单字段 `file=@D:\docs\产品手册.docx`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "上传解析成功", "data": { "ly_file_id": 1, "ly_file_name": "产品手册.docx", "ly_chunk_count": 12 } }`
  - 失败（格式不支持 / 解析失败 / 超限）：`{ "code": 1, "msg": "上传解析失败：<原因>", "data": null }`
- 说明：文件保存到 backend/knowledge/uploads/，解析文本按段落分块（每块 ≤600 字）写入 ly_kb_files / ly_kb_chunks 表
- 修改时间：2026-11-25

## 接口：知识库文件列表

- 接口路径：/api/kb/files
- HTTP 方法：GET
- 请求参数：无
- 响应格式：`{ "code": 0, "msg": "查询成功", "data": [ { "id": 1, "file_name": "ly_网站使用说明.txt", "file_size": 2400, "file_type": "txt", "chunk_count": 8, "create_time": "..." } ] }`
- 修改时间：2026-11-25

## 接口：删除知识库文件

- 接口路径：/api/kb/files/:id
- HTTP 方法：DELETE
- 请求参数：URL 路径参数 id（文件 ID）
  - 请求示例：`DELETE /api/kb/files/1`
- 响应格式：成功 `{ "code": 0, "msg": "删除成功", "data": null }`；失败 `{ "code": 1, "msg": "文件不存在或已删除", "data": null }`
- 说明：同时删除 ly_kb_files / ly_kb_chunks 记录与磁盘文件
- 修改时间：2026-11-25

## 接口：知识库 RAG 问答

- 接口路径：/api/kb/ask
- HTTP 方法：POST
- 请求参数（JSON 请求体）：
  - `ly_question`（string，必填）：用户问题
  - 请求示例：`{ "ly_question": "这个网站有哪些功能页面？" }`
- 响应格式：
  - 成功：`{ "code": 0, "msg": "回答成功", "data": { "ly_reply": "根据知识库，本网站包含……", "ly_sources": [ { "ly_file_name": "ly_网站使用说明.txt", "ly_chunk_index": 2, "ly_content": "（命中的原文片段，最长 200 字）" } ] } }`
  - 失败：`{ "code": 1, "msg": "问答失败：<原因>", "data": null }`
- 说明：RAG 流程——关键词评分检索 ly_kb_chunks 取最相关 4 块拼入提示词，调用七牛大模型（qiniu/conatus-free）生成答案；发送给大模型与大模型返回的完整数据会输出到服务端控制台
- 修改时间：2026-11-25

## 接口：图像识别

- 接口路径：/api/vision/recognize
- HTTP 方法：POST（multipart/form-data）
- 请求参数：
  - `file`（file，必填）：图片文件，支持 jpg / png / webp / gif，5MB 以内
  - 请求示例：表单字段 `file=@D:\images\photo.jpg`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "识别成功", "data": { "ly_file_name": "photo.jpg", "ly_description": "这是一张……" } }`
  - 失败（格式不支持 / 超限 / 模型异常）：`{ "code": 1, "msg": "识别失败：<原因>", "data": null }`
- 数据来源：硅基流动视觉大模型接口 `https://api.siliconflow.cn/v1/chat/completions`（OpenAI 兼容格式，图片以 base64 data URL 内嵌），模型 Qwen/Qwen3-VL-8B-Instruct；API Key 存于 backend/.env（SILICONFLOW_API_KEY + SILICONFLOW_VISION_MODEL），不下发到浏览器；发送给大模型与大模型返回的数据输出到服务端控制台
- 修改时间：2026-11-25

## 接口：语音识别（ASR 语音转文字）

- 接口路径：/api/asr/recognize
- HTTP 方法：POST（multipart/form-data）
- 请求参数：
  - `file`（file，必填）：音频文件，支持 wav / mp3 / m4a / webm / ogg / flac，15MB 以内
  - 请求示例：表单字段 `file=@D:\audio\record.webm`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "识别成功", "data": { "ly_file_name": "record.webm", "ly_text": "今天天气真好", "ly_language": "zh", "ly_duration_seconds": 4 } }`
  - 无语音内容：`{ "code": 0, "msg": "识别完成（音频中没有检测到可识别的语音）", "data": { "ly_text": "", ... } }`
  - 失败：`{ "code": 1, "msg": "识别失败：<原因>", "data": null }`
- 数据来源：硅基流动语音转文字接口 `https://api.siliconflow.cn/v1/audio/transcriptions`（OpenAI Whisper 兼容格式），模型 Qwen/Qwen3-ASR-1.7B；API Key 存于 backend/.env（SILICONFLOW_API_KEY + SILICONFLOW_ASR_MODEL）；发送与返回的数据输出到服务端控制台。
  说明：用户指定的七牛模型 Qwen-Audio-3.0-ASR-Flash 在七牛 key 可用模型列表（91 个）中不存在（直连返回 model_not_found），故改用硅基流动的 Qwen 官方 ASR 模型实现
- 修改时间：2026-11-25

## 接口：iCity AI 聊天（iCity 智慧城市软件专属助手"小i"）

- 接口路径：/api/icity/chat
- HTTP 方法：POST
- 请求参数（JSON 请求体）：
  - `ly_message`（string，必填）：用户本次消息
  - `ly_history`（array，可选）：历史对话数组，元素 `{ "ly_role": "user"|"assistant", "ly_content": "..." }`，服务端最多保留最近 10 条
  - 请求示例：`{ "ly_message": "iCity 有哪些功能？", "ly_history": [] }`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "回复成功", "data": { "ly_reply": "您好，iCity 是一款智慧城市服务软件，核心功能包括……" } }`
  - 失败（空消息 / 模型异常）：`{ "code": 1, "msg": "iCity 助手回复失败：<原因>", "data": null }`
- 数据来源：硅基流动 chat/completions 接口（OpenAI 兼容格式），模型取 backend/.env 的 SILICONFLOW_MODEL，系统人设为 iCity 智慧城市服务软件专属助手（城市资讯/交通出行/生活缴费/政务预约/汽车导航/小游戏）；API Key 存于 backend/.env（SILICONFLOW_API_KEY），不下发到浏览器；发送给大模型与大模型返回的完整数据输出到服务端控制台
- 修改时间：2026-11-30

## 接口：iCity 在线客服（七牛大模型驱动）

- 接口路径：/api/icity/service
- HTTP 方法：POST
- 请求参数（JSON 请求体）：
  - `ly_message`（string，必填）：用户本次消息
  - `ly_history`（array，可选）：历史对话数组，元素 `{ "ly_role": "user"|"assistant", "ly_content": "..." }`，服务端最多保留最近 10 条
  - 请求示例：`{ "ly_message": "怎么缴纳水电费？", "ly_history": [] }`
- 响应格式（统一 JSON）：
  - 成功：`{ "code": 0, "msg": "回复成功", "data": { "ly_reply": "您好，在 iCity 首页点击'生活缴费'……" } }`
  - 失败（空消息 / 模型异常）：`{ "code": 1, "msg": "iCity 客服回复失败：<原因>", "data": null }`
- 数据来源：七牛 chat/completions 接口 `https://api.qnaigc.com/v1/chat/completions`（OpenAI 兼容格式），模型 qiniu/conatus-free，系统人设为 iCity 在线客服"小i"；API Key 存于 backend/.env（QINIU_CUSTOMER_SERVICE_API_KEY），不下发到浏览器；发送给大模型与大模型返回的完整数据输出到服务端控制台
  说明：用户消息中提供的七牛 key（sk-yCJB…）实测 401 Invalid API key，改用 backend/.env 中已验证可用的七牛 key 实现
- 修改时间：2026-11-30

## 2026-11-30 增补：七牛限流自动兜底（影响 /api/customer_service/chat、/api/icity/chat、/api/icity/service、/api/icity_kb/ask）

- 触发条件：七牛免费模型返回 HTTP 429（Too many requests）限流
- 处理方式：服务端自动改用硅基流动模型（backend/.env 的 SILICONFLOW_MODEL）以完全相同的对话内容与人设完成本次回答，接口响应格式不变，前端无感知；兜底切换与返回数据均输出到服务端控制台（标记 [限流兜底]）
- 实现位置：backend/models/ly_ai_fallback.js，被在线客服、iCity AI 聊天、iCity 在线客服、iCity 知识库四个模块引用
- 修改时间：2026-11-30

## 2026-11-30 增补：大模型提示词与原始响应回传前端（影响 /api/icity/service、/api/icity_kb/ask）

- 变更内容：两个接口的成功响应 data 中新增两个字段——`ly_llm_request`（发送给大模型的完整 messages 数组：系统提示词 + 检索到的知识库片段/上下文 + 本次消息）与 `ly_llm_response`（大模型原始 JSON 响应，含 choices；若触发限流兜底则为硅基流动的原始响应）
- 前端配合：icity_service.html 与 icity_kb.html 页面在浏览器控制台输出全部请求/响应数据——`发送给后端的数据`、`后端返回的数据`、`发送给大模型的提示词`、`大模型原始响应`（console.log）；失败时 console.error
- 修改时间：2026-11-30

## 2026-11-30 增补：控制台日志改为参考格式（icity_service / icity_kb 两页）

- 变更内容：data 新增 `ly_llm_model`（本次实际调用的大模型名，触发限流兜底时显示硅基流动模型名）；前端控制台日志改为带标签格式，与参考项目一致：
  - `【iCity客服】/【iCity知识库】发送给大模型的完整提示词：{ JSON.stringify(messages, null, 2) 展开的 JSON }`
  - `【iCity客服】/【iCity知识库】本次调用模型：<模型名>`
  - `【iCity客服】/【iCity知识库】接收到大模型的回答（完整内容）：`
  - 知识库页每条来源一行：`【来源：文件名｜块N】片段内容`
- 修改时间：2026-11-30

## 接口组：iCity 知识库（RAG，专属表 ly_icity_kb_files / ly_icity_kb_chunks）

- 接口路径：/api/icity_kb/upload
- HTTP 方法：POST（multipart/form-data）
- 请求参数：`file`（file，必填）：知识库文档，支持 txt / md / pdf / doc / docx / pptx，10MB 以内
- 响应格式：成功 `{ "code": 0, "msg": "上传解析成功", "data": { "ly_file_id": 1, "ly_file_name": "ly_iCity功能说明书.txt", "ly_chunk_count": 4 } }`；失败 `{ "code": 1, "msg": "上传解析失败：<原因>", "data": null }`

- 接口路径：/api/icity_kb/files
- HTTP 方法：GET
- 响应格式：成功 `{ "code": 0, "msg": "查询成功", "data": [ { "id": 1, "file_name": "ly_iCity功能说明书.txt", "file_size": 1876, "file_type": "txt", "chunk_count": 4, "create_time": "2026-11-30T08:00:00.000Z" } ] }`

- 接口路径：/api/icity_kb/files/:id
- HTTP 方法：DELETE
- 响应格式：成功 `{ "code": 0, "msg": "删除成功", "data": null }`（同时删除数据库记录与磁盘文件）；文件不存在 `{ "code": 1, "msg": "文件不存在或已删除", "data": null }`

- 接口路径：/api/icity_kb/ask
- HTTP 方法：POST（JSON 请求体 `{ "ly_question": "怎么缴纳水电费？" }`）
- 响应格式：成功 `{ "code": 0, "msg": "回答成功", "data": { "ly_reply": "在 iCity 缴纳水电费的操作路径是……", "ly_sources": [ { "ly_file_name": "ly_iCity功能说明书.txt", "ly_chunk_index": 3, "ly_content": "（命中原文片段，最长 200 字）" } ] } }`；失败 `{ "code": 1, "msg": "问答失败：<原因>", "data": null }`
- 说明：RAG 流程——中文 2-gram 关键词评分检索 ly_icity_kb_chunks 取最相关 4 块拼入提示词，调用七牛大模型（qiniu/conatus-free，系统人设 iCity 知识库助手"小i"，仅依据知识库回答）生成答案并返回引用来源；发送给大模型与大模型返回的完整数据输出到服务端控制台（标记 [iCity 知识库]）
- 修改时间：2026-11-30

/**
 * 姓名：刘悦 | 学号：24002120220
 * 时间：2026-11-30 | 大模型：GLM-5.3-Flash
 * 功能名称：iCity 在线客服页脚本
 * 功能说明：调用后端 POST /api/icity/service（七牛大模型 qiniu/conatus-free）实现
 *           iCity 客服"小i"的多轮对话；发送/返回数据输出到浏览器控制台；
 *           支持快捷提问、Enter 发送、发送中动画、失败提示、清空对话
 */

const ly_api_url = '/api/icity/service';
// 多轮对话上下文（最多保留 10 条发给后端）
const ly_history = [];

// 获取页面元素
const ly_chat_box = document.getElementById('ly_chat_box');
const ly_input = document.getElementById('ly_input');
const ly_send_btn = document.getElementById('ly_send_btn');
const ly_error_tip = document.getElementById('ly_error_tip');

// 功能：向聊天区追加一条消息气泡；ly_who 为 'user' / 'ai'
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

// 功能：显示/隐藏错误提示条
function ly_show_error(ly_text) {
  if (ly_text) {
    ly_error_tip.textContent = ly_text;
    ly_error_tip.style.display = 'block';
    console.error('iCity 在线客服错误：' + ly_text);
  } else {
    ly_error_tip.style.display = 'none';
  }
}

// 功能：发送消息到后端并渲染客服回复（含发送中三点动画）
async function ly_send(ly_text) {
  const ly_message = (ly_text !== undefined ? ly_text : ly_input.value).trim();
  if (!ly_message) return;

  ly_show_error(null);
  if (ly_text === undefined) ly_input.value = '';
  ly_add_msg('user', ly_message);
  ly_history.push({ ly_role: 'user', ly_content: ly_message });
  ly_set_loading(true);

  // 插入"正在输入"三点动画气泡
  const ly_ai_bubble = ly_add_msg('ai', '');
  ly_ai_bubble.innerHTML = '<span class="ly_typing"><i></i><i></i><i></i></span>';

  try {
    console.log('发送给后端的数据：', JSON.stringify({ ly_message: ly_message, ly_history: ly_history }, null, 2));
    const ly_res = await fetch(ly_api_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ly_message: ly_message, ly_history: ly_history })
    });
    const ly_data = await ly_res.json();
    console.log('后端返回的数据：', ly_data);

    if (ly_data.code === 0) {
      ly_ai_bubble.textContent = ly_data.data.ly_reply;
      ly_history.push({ ly_role: 'assistant', ly_content: ly_data.data.ly_reply });
      // 按参考格式输出发送给大模型的完整提示词、本次调用模型与完整回答
      console.log('【iCity客服】发送给大模型的完整提示词：' + JSON.stringify(ly_data.data.ly_llm_request || [], null, 2));
      console.log('【iCity客服】本次调用模型：' + (ly_data.data.ly_llm_model || '未知'));
      console.log('【iCity客服】接收到大模型的回答（完整内容）：\n' + ly_data.data.ly_reply);
    } else {
      ly_ai_bubble.textContent = '（回复失败）';
      ly_show_error(ly_data.msg || '未知错误');
    }
  } catch (ly_err) {
    ly_ai_bubble.textContent = '（网络异常，请稍后重试）';
    ly_show_error('网络异常：' + ly_err.message);
  } finally {
    ly_set_loading(false);
    ly_chat_box.scrollTop = ly_chat_box.scrollHeight;
  }
}

// 功能：切换发送中状态（禁用按钮与输入框）
function ly_set_loading(ly_loading) {
  ly_send_btn.disabled = ly_loading;
  ly_input.disabled = ly_loading;
}

// 功能：清空对话记录与上下文，恢复初始欢迎语
function ly_clear_chat() {
  ly_history.length = 0;
  ly_chat_box.innerHTML = '';
  ly_add_msg('ai', '您好，我是 iCity 在线客服小i 😊 很高兴为您服务！关于城市资讯、交通出行、生活缴费、政务预约、汽车导航等功能的任何问题，都可以咨询我～');
  ly_show_error(null);
  console.log('对话已清空');
}

// 绑定事件：发送按钮、Enter 发送、快捷提问、清空按钮
ly_send_btn.addEventListener('click', function () { ly_send(); });
ly_input.addEventListener('keydown', function (ly_e) {
  if (ly_e.key === 'Enter' && !ly_e.shiftKey) {
    ly_e.preventDefault();
    ly_send();
  }
});
Array.from(document.querySelectorAll('.ly_quick_btn')).forEach(function (ly_btn) {
  ly_btn.addEventListener('click', function () { ly_send(ly_btn.textContent); });
});
document.getElementById('ly_clear_btn').addEventListener('click', ly_clear_chat);

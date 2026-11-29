/**
 * AI 与语音层 —— C（AI 语音技术 & 跑通 PM）的专属文件。
 *
 * A（本角色）这里是「临时 Mock 占位」，用来跑通闭环与降级。
 * C 交付后替换内部实现，但保持导出接口不变：
 *
 *   window.AGRI_AI = {
 *     askAI(question, product) -> Promise<string>,  // 带 4 秒超时，失败走本地兜底
 *     speakText(text, { onEnd }) -> void,           // Web Speech API，无网也能播
 *     stopSpeak() -> void,
 *     state: { mode: 'local' | 'online' | 'fallback' }
 *   }
 *
 * 想把 AI 接到真实大模型：在页面里设置
 *   window.AGRI_CONFIG = { aiEndpoint: 'https://your-api/chat' }
 * 接口约定：POST JSON { question, product } -> { answer: string }
 * 4 秒内没返回或报错，自动回落到本地兜底。
 */
window.AGRI_AI = (function () {
  const state = { mode: 'local' };

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function localAnswer(question, product) {
    return window.AGRI_DATA.answerLocally(question, product);
  }

  async function askAI(question, product) {
    const cfg = window.AGRI_CONFIG || {};
    const endpoint = cfg.aiEndpoint;

    // 1) 有配置就走真实接口：4 秒超时 + 失败兜底
    if (endpoint) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 4000);
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, product }),
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json();
          if (data && typeof data.answer === 'string' && data.answer.trim()) {
            state.mode = 'online';
            return data.answer.trim();
          }
        }
      } catch (err) {
        // 超时 / 断网 / 报错 —— 什么都不做，走下面的兜底
      }
      state.mode = 'fallback';
    }

    // 2) 本地兜底：模拟一点"思考"延迟，保证有网没网都能答
    await sleep(260 + Math.random() * 320);
    return localAnswer(question, product);
  }

  function speakText(text, opts) {
    const options = opts || {};
    if (!('speechSynthesis' in window) || !text) {
      if (typeof options.onEnd === 'function') options.onEnd();
      return false;
    }
    stopSpeak();

    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'zh-CN';
    u.rate = 1.0;
    u.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices() || [];
    const zh = voices.find((v) => /zh|Chinese|中文/i.test(v.lang) || /zh|Chinese/i.test(v.name));
    if (zh) u.voice = zh;

    u.onend = () => { if (typeof options.onEnd === 'function') options.onEnd(); };
    u.onerror = () => { if (typeof options.onEnd === 'function') options.onEnd(); };

    window.speechSynthesis.speak(u);
    return true;
  }

  function stopSpeak() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  return { askAI, speakText, stopSpeak, state };
})();

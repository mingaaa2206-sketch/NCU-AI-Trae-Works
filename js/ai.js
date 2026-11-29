/**
 * AI 与语音层 —— 原计划由 C（AI 语音技术）交付；仓库中未找到 C 的实现，
 * 这里补上可用的接入层，保证闭环与离线降级可用。
 *
 * 接口：
 *   window.AGRI_AI.askAI(question, product) -> Promise<{ reply, basis }>
 *       · 若配置了 window.AGRI_CONFIG.aiEndpoint，则 4 秒超时请求真实大模型；
 *       · 超时 / 断网 / 报错 一律回落到 B 的本地兜底问答。
 *   window.AGRI_AI.speakText(text, { onEnd })   Web Speech API，无网也能播
 *   window.AGRI_AI.stopSpeak()
 *   window.AGRI_AI.state = { mode: 'local' | 'online' | 'fallback' }
 *
 * 接真实大模型：在 index.html 里设置
 *   window.AGRI_CONFIG = { aiEndpoint: 'https://your-api/chat' }
 * POST JSON { question, product } -> { answer | reply: string, basis?: string }
 */
window.AGRI_AI = (function () {
  const state = { mode: 'local' };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function localAnswer(question, product) {
    const res = window.answerQuestionLocal(question, product) || {};
    return { reply: res.reply || '', basis: res.basis || '' };
  }

  async function askAI(question, product) {
    const cfg = window.AGRI_CONFIG || {};
    const endpoint = cfg.aiEndpoint;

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
          const reply = data && (data.answer || data.reply);
          if (typeof reply === 'string' && reply.trim()) {
            state.mode = 'online';
            return { reply: reply.trim(), basis: (data && data.basis) || '' };
          }
        }
      } catch (err) {
        /* 超时 / 断网 / 报错 —— 走本地兜底 */
      }
      state.mode = 'fallback';
    }

    await sleep(240 + Math.random() * 300);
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

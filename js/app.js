/**
 * 页面逻辑 —— A（主理 / 页面架构）。
 *
 * 职责：三栏渲染、选品 → 脚本 → 客服联动、改价实时同步、语音播报、
 * 以及把 B 的 data.js、C 的 ai.js 接进页面。A 只操作本文件与 index.html / style.css。
 */
(function () {
  const D = window.AGRI_DATA;
  const AI = window.AGRI_AI;

  const state = {
    selectedId: D.products[0].id,
    overrides: {},   // id -> 现场改后的价格
    playing: false
  };

  const $ = (sel, root) => (root || document).querySelector(sel);

  const el = {
    productList: $('#productList'),
    productCount: $('#productCount'),
    scriptBody: $('#scriptBody'),
    chatBody: $('#chatBody'),
    chips: $('#chips'),
    chatForm: $('#chatForm'),
    chatInput: $('#chatInput'),
    statusPill: $('#statusPill'),
    playAllBtn: $('#playAllBtn'),
    prompterBtn: $('#prompterBtn'),
    prompter: $('#prompter'),
    prompterTitle: $('#prompterTitle'),
    prompterSub: $('#prompterSub'),
    promptText: $('#promptText'),
    prompterPlay: $('#prompterPlay'),
    prompterClose: $('#prompterClose')
  };

  // ---------- 状态读取 ----------
  function currentProduct() {
    const base = D.products.find((p) => p.id === state.selectedId);
    const price = state.overrides[base.id] != null ? state.overrides[base.id] : base.price;
    return Object.assign({}, base, { price });
  }

  function fullScript() {
    return D.buildScript(currentProduct()).map((s) => s.text).join(' ');
  }

  // ---------- 选品卡 ----------
  function renderProducts() {
    el.productCount.textContent = D.products.length + ' 个特产';
    el.productList.innerHTML = '';

    D.products.forEach((base) => {
      const active = base.id === state.selectedId;
      const price = state.overrides[base.id] != null ? state.overrides[base.id] : base.price;

      const card = document.createElement('div');
      card.className = 'pcard' + (active ? ' active' : '');
      card.dataset.id = base.id;

      card.innerHTML = `
        <div class="pcard-top">
          <span class="pname">${base.name}</span>
          <span class="porigin">${base.origin}</span>
        </div>
        <div class="pprice" id="price-${base.id}">¥${price} <small>/ ${base.unit}</small></div>
        <div class="ptags">${base.sellingPoints.map((s) => `<span class="ptag">${s}</span>`).join('')}</div>
        <div class="pmeta"><span>🚚 ${base.shipDays}h 发货</span><span>🛡 ${base.afterSale}</span></div>
        ${active ? `
          <div class="price-edit">
            <label for="edit-${base.id}">现场改价：</label>
            <input id="edit-${base.id}" type="number" min="1" step="1" data-price="${base.id}" value="${price}">
            <span>元</span>
            <span class="edit-tip">改完看中间脚本和右边客服同步</span>
          </div>` : ''}
      `;
      el.productList.appendChild(card);
    });
  }

  el.productList.addEventListener('click', (e) => {
    if (e.target.closest('.price-edit')) return; // 编辑价格不算切换
    const card = e.target.closest('.pcard');
    if (!card) return;
    const id = card.dataset.id;
    if (id === state.selectedId) return;

    state.selectedId = id;
    renderProducts();
    renderScript();
    pushBot(`已切换到「${currentProduct().name}」，可以问我价格、发货或售后。`);
  });

  // 改价：输入即时同步脚本；失焦时给客服一条确认，证明"改价 → 回答同步"
  el.productList.addEventListener('input', (e) => {
    const input = e.target.closest('[data-price]');
    if (!input) return;
    const id = input.dataset.price;
    const val = parseInt(input.value, 10);

    if (!isFinite(val) || val <= 0) {
      delete state.overrides[id];
    } else {
      state.overrides[id] = val;
    }

    const p = D.products.find((x) => x.id === id);
    const shown = state.overrides[id] != null ? state.overrides[id] : p.price;
    const priceEl = document.getElementById('price-' + id);
    if (priceEl) priceEl.innerHTML = `¥${shown} <small>/ ${p.unit}</small>`;

    renderScript();
  });

  el.productList.addEventListener('change', (e) => {
    const input = e.target.closest('[data-price]');
    if (!input) return;
    if (input.dataset.price !== state.selectedId) return;
    const p = currentProduct();
    pushBot(`价格已更新为 ¥${p.price} / ${p.unit}，我这边回答会按新价格来。`);
  });

  // ---------- 3 分钟脚本 ----------
  function renderScript() {
    const p = currentProduct();
    const segs = D.buildScript(p);

    const list = document.createElement('div');
    list.className = 'script-list';

    segs.forEach((s, i) => {
      const seg = document.createElement('div');
      seg.className = 'seg';
      seg.innerHTML = `
        <span class="seg-dot"></span>
        <div class="seg-head">
          <span class="seg-time">${s.time}</span>
          <span class="seg-label">${s.label}</span>
        </div>
        <p class="seg-text">${s.text}</p>
        <button class="btn ghost seg-play" type="button" data-play="${i}">▶ 播这段</button>
      `;
      list.appendChild(seg);
    });

    el.scriptBody.innerHTML = '';
    el.scriptBody.appendChild(list);

    el.promptText.innerHTML = segs
      .map((s) => `<p><b>${s.time}　${s.label}</b><br>${s.text}</p>`)
      .join('');
  }

  el.scriptBody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-play]');
    if (!btn) return;
    const idx = Number(btn.dataset.play);
    const seg = D.buildScript(currentProduct())[idx];
    speak(seg.text);
  });

  // ---------- 语音播报（接入 C 的 speakText） ----------
  function setPlayingUI(on) {
    state.playing = on;
    el.playAllBtn.textContent = on ? '⏹ 停止' : '▶ 播报全文';
    el.prompterPlay.textContent = on ? '⏹ 停止' : '▶ 播放';
    document.querySelectorAll('.seg-play').forEach((b) => {
      b.textContent = on ? '⏹ 停止' : '▶ 播这段';
    });
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) {
      pushBot('当前浏览器不支持语音播报，建议用 Chrome / Edge 演示。');
      return;
    }
    if (state.playing) {
      AI.stopSpeak();
      setPlayingUI(false);
      return;
    }
    setPlayingUI(true);
    AI.speakText(text, { onEnd: () => setPlayingUI(false) });
  }

  el.playAllBtn.addEventListener('click', () => speak(fullScript()));

  // ---------- 提词模式 ----------
  el.prompterBtn.addEventListener('click', () => {
    const p = currentProduct();
    el.prompterTitle.textContent = `${p.name} · 3 分钟脚本`;
    el.prompterSub.textContent = `${p.origin} · ¥${p.price} / ${p.unit} · ${p.shipDays}h 发货 · ${p.afterSale}`;
    el.prompter.classList.add('show');
  });
  el.prompterClose.addEventListener('click', () => el.prompter.classList.remove('show'));
  el.prompterPlay.addEventListener('click', () => speak(fullScript()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') el.prompter.classList.remove('show');
  });

  // ---------- 客服问答 ----------
  function pushMsg(role, text) {
    const div = document.createElement('div');
    div.className = 'msg ' + role;

    if (role === 'bot') {
      const who = document.createElement('div');
      who.className = 'who';
      who.textContent = '客服小助手';
      const span = document.createElement('span');
      span.textContent = text;
      div.appendChild(who);
      div.appendChild(span);
    } else {
      div.textContent = text;
    }

    el.chatBody.appendChild(div);
    el.chatBody.scrollTop = el.chatBody.scrollHeight;
    return div;
  }

  function pushBot(text) {
    return pushMsg('bot', text);
  }

  function showTyping() {
    const div = document.createElement('div');
    div.className = 'msg bot';
    div.innerHTML = '<div class="who">客服小助手</div><span class="dots"><i></i><i></i><i></i></span>';
    el.chatBody.appendChild(div);
    el.chatBody.scrollTop = el.chatBody.scrollHeight;
    return div;
  }

  function updateStatus() {
    const online = AI.state.mode === 'online';
    el.statusPill.innerHTML = `<span class="dot"></span>${online ? 'AI 在线' : '本地兜底 · 可离线'}`;
  }

  async function send(text) {
    const msg = (text || '').trim();
    if (!msg) return;

    pushMsg('user', msg);
    el.chatInput.value = '';

    const typing = showTyping();
    let answer;
    try {
      answer = await AI.askAI(msg, currentProduct());
    } catch (err) {
      answer = D.answerLocally(msg, currentProduct());
    }
    typing.remove();
    pushBot(answer);
    updateStatus();
  }

  el.chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    send(el.chatInput.value);
  });

  // 快捷提问（对应通关：价格 / 发货 / 售后）
  ['能便宜点吗？', '多久发货？', '坏了怎么办？', '是哪里产的？'].forEach((q) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = q;
    b.addEventListener('click', () => send(q));
    el.chips.appendChild(b);
  });

  // ---------- 初始化 ----------
  function init() {
    renderProducts();
    renderScript();
    pushBot('你好，我是客服小助手。可以问我价格、发货或售后；在左边改价，我这里的回答会同步。');

    // 预加载系统语音，避免首次播放没声音
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
    updateStatus();
  }

  init();
})();

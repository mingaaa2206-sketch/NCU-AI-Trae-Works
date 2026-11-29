/**
 * 页面逻辑 —— A（主理 / 页面架构）。
 *
 * 三栏渲染、选品 → 脚本 → 客服联动、现场改价实时同步、语音播报、提词模式；
 * 数据来自 B 的 products/scriptTemplates/qaFallback/complianceCheck，
 * AI 与语音来自 C 的接入层（js/ai.js）。
 */
(function () {
  const PRODUCTS = window.PRODUCTS;
  const AI = window.AGRI_AI;

  const state = {
    selectedId: PRODUCTS[0].id,
    overrides: {},       // id -> 现场改后的价格字符串
    style: 'warm',       // 'warm' 亲切版 | 'energetic' 热情版
    playing: false,
    renderedSegs: []     // 当前渲染且已过合规的脚本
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
    toneBtn: $('#toneBtn'),
    prompterBtn: $('#prompterBtn'),
    complianceBadge: $('#complianceBadge'),
    prompter: $('#prompter'),
    prompterTitle: $('#prompterTitle'),
    prompterSub: $('#prompterSub'),
    promptText: $('#promptText'),
    prompterPlay: $('#prompterPlay'),
    prompterClose: $('#prompterClose')
  };

  // ---------- 状态读取 ----------
  function currentProduct() {
    const base = PRODUCTS.find((p) => p.id === state.selectedId);
    const price = state.overrides[base.id] != null ? state.overrides[base.id] : base.price;
    return Object.assign({}, base, { price });
  }

  function fullScriptText() {
    return state.renderedSegs.map((s) => s.speech).join(' ');
  }

  // ---------- 选品卡 ----------
  function renderProducts() {
    el.productCount.textContent = PRODUCTS.length + ' 个特产';
    el.productList.innerHTML = '';

    PRODUCTS.forEach((base) => {
      const active = base.id === state.selectedId;
      const price = state.overrides[base.id] != null ? state.overrides[base.id] : base.price;

      const card = document.createElement('div');
      card.className = 'pcard' + (active ? ' active' : '');
      card.dataset.id = base.id;

      card.innerHTML = `
        <div class="pcard-head">
          <div class="pthumb">${base.name.charAt(0)}</div>
          <div class="pinfo">
            <span class="pname">${base.name}</span>
            <span class="porigin" title="${base.origin}">${base.origin}</span>
          </div>
          <span class="pradio" aria-hidden="true"></span>
        </div>
        <div class="pprice" id="price-${base.id}">¥${price}<small>/ ${base.spec}</small></div>
        <div class="ptags">${base.sellingPoints.map((s) => `<span class="ptag">${s}</span>`).join('')}</div>
        <div class="pmeta">
          <span class="meta-line">🚚 ${base.shipping}</span>
          <span class="meta-line">🛡 ${base.afterSale}</span>
        </div>
        ${active ? `
          <div class="price-edit">
            <label for="edit-${base.id}">现场改价：</label>
            <input id="edit-${base.id}" type="number" min="0.1" step="0.1" data-price="${base.id}" value="${price}">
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

  // 改价：即时同步脚本；失焦时给客服一条确认（证明"改价 → 回答同步"）
  el.productList.addEventListener('input', (e) => {
    const input = e.target.closest('[data-price]');
    if (!input) return;
    const id = input.dataset.price;
    const val = parseFloat(input.value);

    if (!isFinite(val) || val <= 0) {
      delete state.overrides[id];
    } else {
      state.overrides[id] = String(val);
    }

    const p = PRODUCTS.find((x) => x.id === id);
    const shown = state.overrides[id] != null ? state.overrides[id] : p.price;
    const priceEl = document.getElementById('price-' + id);
    if (priceEl) priceEl.innerHTML = `¥${shown}<small>/ ${p.spec}</small>`;

    renderScript();
  });

  el.productList.addEventListener('change', (e) => {
    const input = e.target.closest('[data-price]');
    if (!input) return;
    if (input.dataset.price !== state.selectedId) return;
    const p = currentProduct();
    pushBot(`价格已更新为 ¥${p.price} / ${p.spec}，我这边回答会按新价格来。`);
  });

  // ---------- 3 分钟脚本 ----------
  function renderScript() {
    const p = currentProduct();
    const raw = window.generateLocalScript(p, state.style);

    // 过一遍 B 的合规词库，页面只展示安全文案
    const foundAll = [];
    const segs = raw.map((s) => {
      const c = window.checkCompliance(s.speech);
      c.foundWords.forEach((w) => { if (!foundAll.includes(w)) foundAll.push(w); });
      return { time: s.time, title: s.title, action: s.action, speech: c.safeText };
    });
    state.renderedSegs = segs;

    const rhythm = document.createElement('div');
    rhythm.className = 'rhythm';
    rhythm.innerHTML = `
      <div class="rhythm-bar">
        <span class="rb rb-a" style="flex:30"></span>
        <span class="rb rb-b" style="flex:60"></span>
        <span class="rb rb-c" style="flex:60"></span>
        <span class="rb rb-d" style="flex:30"></span>
      </div>
      <div class="rhythm-cap">
        <span>当前：<b>${p.name}</b> · 总时长 3:00</span>
        <span>4 段 · 可直接照读</span>
      </div>
    `;

    const list = document.createElement('div');
    list.className = 'script-list';
    segs.forEach((s, i) => {
      const seg = document.createElement('div');
      seg.className = 'seg';
      seg.innerHTML = `
        <div class="seg-head">
          <span class="seg-time">${s.time}</span>
          <span class="seg-label">${s.title}</span>
          <button class="btn ghost seg-play" type="button" data-play="${i}" title="播这段">▶</button>
        </div>
        <p class="seg-action">动作：${s.action}</p>
        <p class="seg-text">${s.speech}</p>
      `;
      list.appendChild(seg);
    });

    el.scriptBody.innerHTML = '';
    el.scriptBody.appendChild(rhythm);
    el.scriptBody.appendChild(list);

    el.promptText.innerHTML = segs
      .map((s) => `<p><b>${s.time}　${s.title}</b><br>${s.speech}</p>`)
      .join('');

    renderComplianceBadge(foundAll);
  }

  function renderComplianceBadge(foundWords) {
    if (!el.complianceBadge) return;
    if (!foundWords.length) {
      el.complianceBadge.textContent = '✓ 合规通过';
      el.complianceBadge.className = 'compliance-badge ok';
      el.complianceBadge.title = '按 B 的合规词库检查，未发现极限词';
    } else {
      el.complianceBadge.textContent = `已修正 ${foundWords.length} 处极限词`;
      el.complianceBadge.className = 'compliance-badge warn';
      el.complianceBadge.title = '命中：' + foundWords.join('、');
    }
  }

  el.scriptBody.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-play]');
    if (!btn) return;
    const idx = Number(btn.dataset.play);
    const seg = state.renderedSegs[idx];
    if (seg) speak(seg.speech);
  });

  // ---------- 语气切换（用 B 的 style 参数） ----------
  if (el.toneBtn) {
    el.toneBtn.addEventListener('click', () => {
      state.style = state.style === 'warm' ? 'energetic' : 'warm';
      el.toneBtn.textContent = state.style === 'warm' ? '亲切版' : '热情版';
      renderScript();
    });
  }

  // ---------- 语音播报（C 的 speakText） ----------
  function setPlayingUI(on) {
    state.playing = on;
    el.playAllBtn.textContent = on ? '⏹ 停止' : '▶ 播报全文';
    el.prompterPlay.textContent = on ? '⏹ 停止' : '▶ 播放';
    document.querySelectorAll('.seg-play').forEach((b) => {
      b.textContent = on ? '⏹' : '▶';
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

  el.playAllBtn.addEventListener('click', () => speak(fullScriptText()));

  // ---------- 提词模式 ----------
  el.prompterBtn.addEventListener('click', () => {
    const p = currentProduct();
    el.prompterTitle.textContent = `${p.name} · 3 分钟脚本`;
    el.prompterSub.textContent = `${p.origin} · ¥${p.price} / ${p.spec}`;
    el.prompter.classList.add('show');
  });
  el.prompterClose.addEventListener('click', () => el.prompter.classList.remove('show'));
  el.prompterPlay.addEventListener('click', () => speak(fullScriptText()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') el.prompter.classList.remove('show');
  });

  // ---------- 客服问答 ----------
  function pushMsg(role, text, basis) {
    const row = document.createElement('div');
    row.className = 'msg ' + role;

    if (role === 'bot') {
      const avatar = document.createElement('div');
      avatar.className = 'avatar';
      avatar.textContent = '客';

      const bubble = document.createElement('div');
      bubble.className = 'bubble';

      const who = document.createElement('div');
      who.className = 'who';
      who.textContent = '客服小助手';

      const body = document.createElement('div');
      body.className = 'text';
      body.textContent = text;

      bubble.appendChild(who);
      bubble.appendChild(body);

      if (basis) {
        const b = document.createElement('div');
        b.className = 'basis';
        b.textContent = '依据：' + basis;
        bubble.appendChild(b);
      }

      row.appendChild(avatar);
      row.appendChild(bubble);
    } else {
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      bubble.textContent = text;
      row.appendChild(bubble);
    }

    el.chatBody.appendChild(row);
    el.chatBody.scrollTop = el.chatBody.scrollHeight;
    return row;
  }

  function pushBot(text, basis) {
    return pushMsg('bot', text, basis);
  }

  function showTyping() {
    const row = document.createElement('div');
    row.className = 'msg bot';
    row.innerHTML = '<div class="avatar">客</div><div class="bubble"><div class="who">客服小助手</div><span class="dots"><i></i><i></i><i></i></span></div>';
    el.chatBody.appendChild(row);
    el.chatBody.scrollTop = el.chatBody.scrollHeight;
    return row;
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
    let res;
    try {
      res = await AI.askAI(msg, currentProduct());
    } catch (err) {
      res = window.answerQuestionLocal(msg, currentProduct()) || { reply: '', basis: '' };
    }
    typing.remove();

    const safeReply = window.checkCompliance(res.reply || '').safeText;
    pushBot(safeReply, res.basis);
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

    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }
    updateStatus();
  }

  init();
})();

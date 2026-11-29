/* 经典脚本：选品、脚本、问答与语音联动。 */
(function () {
  const PRODUCTS = window.PRODUCTS.slice();
  const AI = window.AGRI_AI;
  const $ = (selector, root) => (root || document).querySelector(selector);
  const el = {};
  ['productList', 'productCount', 'scriptBody', 'chatBody', 'chips', 'chatForm', 'chatInput', 'statusPill', 'playAllBtn', 'toneBtn', 'prompterBtn', 'complianceBadge', 'prompter', 'prompterTitle', 'prompterSub', 'promptText', 'prompterPlay', 'prompterClose', 'addProductModal', 'addProductForm', 'aiConfigModal', 'aiConfigForm', 'productFeedback', 'configFeedback'].forEach((id) => { el[id] = $('#' + id); });
  const state = { selectedId: PRODUCTS[0].id, overrides: {}, style: 'warm', renderedSegs: [], playing: null, generation: 0, revision: 0, sending: false, customId: 0 };

  function node(tag, className, text) {
    const result = document.createElement(tag);
    if (className) result.className = className;
    if (text != null) result.textContent = String(text);
    return result;
  }
  function safe(text) { return window.checkCompliance(String(text == null ? '' : text)).safeText; }
  function currentProduct() {
    const base = PRODUCTS.find((p) => p.id === state.selectedId);
    return Object.assign({}, base, { price: state.overrides[base.id] != null ? state.overrides[base.id] : base.price, sellingPoints: base.sellingPoints.slice() });
  }
  function fullScriptText() { return state.renderedSegs.map((s) => s.speech).join(' '); }
  function positivePrice(value) { return value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) > 0; }

  function renderPrice(target, price, spec) {
    target.replaceChildren(document.createTextNode('¥' + price), node('small', '', '/ ' + spec));
  }
  function renderProducts() {
    el.productCount.textContent = PRODUCTS.length + ' 个特产';
    el.productList.replaceChildren();
    PRODUCTS.forEach((base) => {
      const active = base.id === state.selectedId;
      const price = state.overrides[base.id] != null ? state.overrides[base.id] : base.price;
      const card = node('div', 'pcard' + (active ? ' active' : ''));
      card.dataset.id = base.id;
      card.tabIndex = 0;
      card.setAttribute('aria-label', '选择特产：' + base.name);
      const head = node('div', 'pcard-head');
      const info = node('div', 'pinfo');
      info.append(node('span', 'pname', base.name), node('span', 'porigin', base.origin));
      const radio = node('span', 'pradio');
      radio.setAttribute('aria-hidden', 'true');
      head.append(node('div', 'pthumb', base.name.charAt(0)), info, radio);
      const priceLine = node('div', 'pprice');
      renderPrice(priceLine, price, base.spec);
      const tags = node('div', 'ptags');
      base.sellingPoints.forEach((point) => tags.append(node('span', 'ptag', point)));
      const meta = node('div', 'pmeta');
      meta.append(node('span', 'meta-line', '发货：' + base.shipping), node('span', 'meta-line', '售后：' + base.afterSale));
      card.append(head, priceLine, tags, meta);
      if (active) {
        const edit = node('div', 'price-edit');
        const label = node('label', '', '现场改价：');
        const input = node('input');
        input.id = 'edit-price';
        label.htmlFor = input.id;
        input.type = 'number';
        input.min = '0';
        input.step = 'any';
        input.required = true;
        input.dataset.price = base.id;
        input.value = price;
        edit.append(label, input, node('span', '', '元'), node('span', 'edit-tip', '改完看中间脚本和右边客服同步'));
        card.append(edit);
      }
      el.productList.append(card);
    });
  }
  function selectCard(event) {
    if (event.target.closest('.price-edit')) return;
    const card = event.target.closest('.pcard');
    if (!card || card.dataset.id === state.selectedId) return;
    state.selectedId = card.dataset.id;
    state.revision++;
    renderProducts();
    renderScript();
    pushBot('已切换到「' + currentProduct().name + '」，可以问我价格、发货或售后。');
  }
  el.productList.addEventListener('click', selectCard);
  el.productList.addEventListener('keydown', (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.pcard')) {
      event.preventDefault();
      selectCard(event);
    }
  });
  el.productList.addEventListener('input', (event) => {
    const input = event.target.closest('[data-price]');
    if (!input) return;
    const value = input.value.trim();
    input.setCustomValidity(positivePrice(value) ? '' : '价格必须是大于零的数字');
    input.setAttribute('aria-invalid', String(!positivePrice(value)));
    if (!positivePrice(value)) return;
    state.overrides[input.dataset.price] = value;
    state.revision++;
    const product = currentProduct();
    renderPrice($('.pprice', input.closest('.pcard')), product.price, product.spec);
    renderScript();
  });
  el.productList.addEventListener('change', (event) => {
    const input = event.target.closest('[data-price]');
    if (!input) return;
    if (!input.reportValidity()) return;
    const product = currentProduct();
    pushBot('价格已更新为 ¥' + product.price + ' / ' + product.spec + '，后续回答按新价格来。');
  });

  function renderScript() {
    stopPlayback();
    const product = currentProduct();
    const found = [];
    state.renderedSegs = window.generateLocalScript(product, state.style).map((segment) => {
      const result = {};
      ['time', 'title', 'action', 'speech'].forEach((key) => {
        const check = window.checkCompliance(String(segment[key] || ''));
        check.foundWords.forEach((word) => { if (!found.includes(word)) found.push(word); });
        result[key] = check.safeText;
      });
      return result;
    });
    const rhythm = node('div', 'rhythm');
    const bar = node('div', 'rhythm-bar');
    ['a', 'b', 'c', 'd'].forEach((letter, index) => {
      const part = node('span', 'rb rb-' + letter);
      part.style.flex = index === 0 || index === 3 ? '30' : '60';
      bar.append(part);
    });
    const caption = node('div', 'rhythm-cap');
    caption.append(node('span', '', '当前：' + product.name + ' · 总时长 3:00'), node('span', '', state.renderedSegs.length + ' 段 · 可直接照读'));
    rhythm.append(bar, caption);
    const list = node('div', 'script-list');
    el.promptText.replaceChildren();
    state.renderedSegs.forEach((segment, index) => {
      const card = node('div', 'seg');
      const head = node('div', 'seg-head');
      const button = node('button', 'btn ghost seg-play', '▶');
      button.type = 'button';
      button.dataset.play = index;
      button.setAttribute('aria-label', '播报第 ' + (index + 1) + ' 段');
      head.append(node('span', 'seg-time', segment.time), node('span', 'seg-label', segment.title), button);
      card.append(head, node('p', 'seg-action', '动作：' + segment.action), node('p', 'seg-text', segment.speech));
      list.append(card);
      const prompt = node('p');
      prompt.append(node('b', '', segment.time + '　' + segment.title), node('br'), document.createTextNode(segment.speech));
      el.promptText.append(prompt);
    });
    el.scriptBody.replaceChildren(rhythm, list);
    el.prompterTitle.textContent = product.name + ' · 3 分钟脚本';
    el.prompterSub.textContent = product.origin + ' · ¥' + product.price + ' / ' + product.spec;
    el.complianceBadge.textContent = found.length ? '已替换 ' + found.length + ' 类风险词' : '未命中当前风险词库';
    el.complianceBadge.className = 'compliance-badge ' + (found.length ? 'warn' : 'ok');
    el.complianceBadge.title = found.length ? '命中：' + found.join('、') + '；仅作词库提示，不代表法律合规结论' : '仅作词库提示，不代表法律合规结论';
    updatePlaybackUI();
  }
  el.toneBtn.addEventListener('click', () => {
    state.style = state.style === 'warm' ? 'energetic' : 'warm';
    el.toneBtn.textContent = state.style === 'warm' ? '亲切版' : '热情版';
    renderScript();
  });

  function updatePlaybackUI() {
    const all = state.playing === 'all';
    el.playAllBtn.textContent = all ? '停止全文' : '▶ 播报全文';
    el.prompterPlay.textContent = all ? '停止全文' : '▶ 播放';
    [el.playAllBtn, el.prompterPlay].forEach((button) => button.setAttribute('aria-pressed', String(all)));
    el.scriptBody.querySelectorAll('[data-play]').forEach((button) => {
      const active = state.playing === Number(button.dataset.play);
      button.textContent = active ? '停止' : '▶';
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', (active ? '停止' : '播报') + '第 ' + (Number(button.dataset.play) + 1) + ' 段');
      button.closest('.seg').classList.toggle('playing', active);
    });
  }
  function stopPlayback() {
    state.generation++;
    state.playing = null;
    AI.stopSpeak();
    updatePlaybackUI();
  }
  function speak(target) {
    if (state.playing === target) { stopPlayback(); return; }
    stopPlayback();
    if (!('speechSynthesis' in window)) { pushBot('当前浏览器不支持语音播报，可直接使用提词模式。'); return; }
    const generation = state.generation;
    state.playing = target;
    updatePlaybackUI();
    const finish = () => {
      if (generation !== state.generation) return;
      state.playing = null;
      updatePlaybackUI();
    };
    try {
      const started = AI.speakText(target === 'all' ? fullScriptText() : state.renderedSegs[target].speech, { onEnd: finish });
      if (started === false) finish();
    } catch (error) { finish(); pushBot('语音未能启动，请使用提词模式。'); }
  }
  el.scriptBody.addEventListener('click', (event) => {
    const button = event.target.closest('[data-play]');
    if (button) speak(Number(button.dataset.play));
  });
  el.playAllBtn.addEventListener('click', () => speak('all'));
  el.prompterPlay.addEventListener('click', () => speak('all'));

  let activeOverlay = null;
  let returnFocus = null;
  function openOverlay(overlay) {
    returnFocus = document.activeElement;
    activeOverlay = overlay;
    overlay.classList.add('show');
    document.body.classList.add('overlay-open');
    $('.app').inert = true;
    (overlay.querySelector('input, button, select, textarea') || overlay).focus();
  }
  function closeOverlay() {
    if (!activeOverlay) return;
    if (activeOverlay === el.aiConfigModal) el.aiConfigForm.elements.apiKey.value = '';
    activeOverlay.classList.remove('show');
    activeOverlay = null;
    $('.app').inert = false;
    document.body.classList.remove('overlay-open');
    if (returnFocus && returnFocus.isConnected) returnFocus.focus();
  }
  [el.addProductModal, el.aiConfigModal].forEach((overlay) => {
    overlay.addEventListener('click', (event) => { if (event.target === overlay || event.target.closest('[data-close-modal]')) closeOverlay(); });
  });
  el.prompter.setAttribute('role', 'dialog');
  el.prompter.setAttribute('aria-modal', 'true');
  el.prompter.setAttribute('aria-labelledby', 'prompterTitle');
  el.prompter.tabIndex = -1;
  el.prompterBtn.addEventListener('click', () => openOverlay(el.prompter));
  el.prompterClose.addEventListener('click', closeOverlay);
  document.addEventListener('keydown', (event) => {
    if (!activeOverlay) return;
    if (event.key === 'Escape') { event.preventDefault(); closeOverlay(); return; }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(activeOverlay.querySelectorAll('button, input, select, textarea, [tabindex="0"]')).filter((item) => !item.disabled && item.getClientRects().length);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first) { event.preventDefault(); activeOverlay.focus(); }
    else if (event.shiftKey && (document.activeElement === first || !activeOverlay.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !activeOverlay.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
  });

  $('#addProductBtn').addEventListener('click', () => {
    el.addProductForm.reset();
    el.productFeedback.textContent = '';
    openOverlay(el.addProductModal);
  });
  el.addProductForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = el.addProductForm.elements;
    const product = {};
    ['name', 'origin', 'spec', 'price', 'shipping', 'afterSale'].forEach((key) => { product[key] = fields[key].value.trim(); });
    product.sellingPoints = fields.sellingPoints.value.split(/[,，、\n]/).map((point) => point.trim()).filter(Boolean);
    const missing = ['name', 'origin', 'spec'].find((key) => !product[key]);
    if (missing || !positivePrice(product.price) || !product.sellingPoints.length) {
      el.productFeedback.textContent = '名称、产地、规格及至少一条有效卖点不能为空，价格必须大于零。';
      fields[missing || (!positivePrice(product.price) ? 'price' : 'sellingPoints')].focus();
      return;
    }
    product.shipping = product.shipping || '发货信息待核实，请咨询商家并以商品页面为准';
    product.afterSale = product.afterSale || '售后信息待核实，请咨询商家并以商品页面为准';
    product.id = 'custom-' + Date.now() + '-' + (++state.customId);
    PRODUCTS.push(product);
    state.selectedId = product.id;
    state.revision++;
    renderProducts();
    renderScript();
    closeOverlay();
    pushBot('已添加并选中「' + product.name + '」，脚本与客服已同步；录入信息请在开播前核实。');
  });

  $('#aiConfigBtn').addEventListener('click', () => {
    const config = AI.getConfig();
    const fields = el.aiConfigForm.elements;
    ['aiEndpoint', 'model', 'apiKey'].forEach((key) => { fields[key].value = config[key] || ''; });
    fields.endpointType.value = config.endpointType === 'endpoint' ? 'endpoint' : 'base';
    fields.rememberKey.checked = config.rememberKey === true;
    el.configFeedback.textContent = '';
    openOverlay(el.aiConfigModal);
  });
  el.aiConfigForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = el.aiConfigForm.elements;
    const config = { aiEndpoint: fields.aiEndpoint.value.trim(), model: fields.model.value.trim(), apiKey: fields.apiKey.value.trim(), endpointType: fields.endpointType.value, rememberKey: fields.rememberKey.checked };
    if (!config.aiEndpoint || !config.model || !config.apiKey) { el.configFeedback.textContent = '请填写有效的接口地址、模型名和 Key。'; return; }
    try {
      const saved = AI.saveConfig(config);
      fields.rememberKey.checked = saved.rememberKey === true;
      updateStatus();
      el.configFeedback.textContent = saved.rememberKey ? '配置已在当前会话生效，连接待验证。已请求记住 Key；若浏览器禁用存储，刷新后需重新配置。' : '配置已在当前会话生效，连接待验证。Key 未持久保存，刷新后需重新输入；浏览器禁用存储时其余配置也仅在内存生效。';
      pushBot(el.configFeedback.textContent);
    } catch (error) { el.configFeedback.textContent = error.message || '配置无效，请检查接口地址。'; }
  });
  $('#clearAiConfigBtn').addEventListener('click', () => {
    AI.clearConfig();
    el.aiConfigForm.reset();
    el.configFeedback.textContent = '当前会话已清空配置，切回本地问答。若浏览器禁用存储，请同时检查站点存储中的旧配置。';
    updateStatus();
  });

  function pushMsg(role, text, basis) {
    const row = node('div', 'msg ' + role);
    const bubble = node('div', 'bubble');
    if (role === 'bot') {
      row.append(node('div', 'avatar', '客'));
      bubble.append(node('div', 'who', '客服小助手'), node('div', 'text', safe(text)));
      if (basis) bubble.append(node('div', 'basis', '依据：' + safe(basis)));
    } else bubble.textContent = text;
    row.append(bubble);
    el.chatBody.append(row);
    el.chatBody.scrollTop = el.chatBody.scrollHeight;
    return row;
  }
  function pushBot(text, basis) { return pushMsg('bot', text, basis); }
  function updateStatus() {
    const labels = { configured: 'AI 已配置 · 待验证', online: 'AI 在线', fallback: 'AI 请求失败 · 本地兜底', local: '本地兜底 · 可离线' };
    const mode = AI.state.mode;
    el.statusPill.dataset.mode = mode;
    el.statusPill.replaceChildren(node('span', 'dot'), document.createTextNode(labels[mode] || labels.local));
  }
  function setSending(sending) {
    state.sending = sending;
    el.chatForm.querySelector('button').disabled = sending;
    el.chips.querySelectorAll('button').forEach((button) => { button.disabled = sending; });
    el.chatForm.setAttribute('aria-busy', String(sending));
  }
  async function send(text) {
    const question = String(text || '').trim();
    if (!question || state.sending) return;
    const snapshot = currentProduct();
    const revision = state.revision;
    setSending(true);
    pushMsg('user', question);
    el.chatInput.value = '';
    const typing = pushMsg('bot', '正在整理回答…');
    try {
      let response;
      try { response = await AI.askAI(question, snapshot); }
      catch (error) { response = window.answerQuestionLocal(question, snapshot); }
      if (revision !== state.revision) { pushBot('等待回答期间商品或价格已变化，已丢弃旧回答，请按当前商品重新提问。'); return; }
      response = response || {};
      pushBot(response.reply || '暂未找到可靠答案，请咨询商家核实。', response.basis);
    } catch (error) { pushBot('本次回答未能完成，请重试或咨询商家核实。'); }
    finally { typing.remove(); setSending(false); updateStatus(); }
  }
  el.chatForm.addEventListener('submit', (event) => { event.preventDefault(); send(el.chatInput.value); });
  ['能便宜点吗？', '多久发货？', '坏了怎么办？', '是哪里产的？', '怎么吃？', '怎么保存？'].forEach((question) => {
    const button = node('button', 'chip', question);
    button.type = 'button';
    button.addEventListener('click', () => send(question));
    el.chips.append(button);
  });
  renderProducts();
  renderScript();
  pushBot('你好，我是客服小助手。可以问我价格、发货或售后；切换商品或改价后，后续回答会同步。');
  updateStatus();
})();

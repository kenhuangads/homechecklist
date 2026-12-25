/* ===================== Part 2: rendering (v3 warm UI, quantities) ===================== */
const scrollMemo = {};
function routeKey() { return [route.screen, route.tab, route.itemId].join('|'); }
function go(next, opts = {}) {
  scrollMemo[routeKey()] = window.scrollY;
  route = Object.assign({ screen: 'tab', tab: 'list', itemId: null, preview: false }, next);
  sstore.set(KEYS.route, route);
  render();
  const y = opts.keepScroll ? (scrollMemo[routeKey()] || 0) : 0;
  requestAnimationFrame(() => window.scrollTo(0, y));
}
function chip(text, cls) { return h('span', { class: 'chip ' + (cls || '') }, text); }
function statusChip(st) { const s = STATUS[st] || STATUS.choosing; return chip(s.label, 's-' + (STATUS[st] ? st : 'choosing')); }
function tierChip(tier) { return chip(tier, 'tier t-' + ({ '指定': 'fixed', '頂級': 'top', '高級': 'mid', '高CP值': 'cp', '替代方案': 'alt', '家人推薦': 'fam' }[tier] || 'alt')); }
function availChip(a) { if (a === 'in_stock') return chip('有現貨', 's-bought'); if (a === 'discontinued') return chip('已下架', 'warn'); if (a === 'unclear') return chip('庫存待確認', 's-choosing'); return null; }
function tagChip(tag) { return chip(tag, 'tag tag-' + tag); }
function fold(title, body, opts = {}) { return h('details', { class: 'fold' + (opts.cls ? ' ' + opts.cls : ''), open: opts.open ? true : null }, h('summary', {}, h('span', {}, title), icon('next', 'chev')), h('div', { class: 'fold-body' }, body)); }
function roomHeader(r, n) { return h('h2', { class: 'h-room' }, r.name, h('span', { class: 'count' }, `${n} 項`)); }
function qtyHint(it) { return it.defaultQty > 1 ? `建議 ${it.defaultQty} 台` : ''; }

function render() {
  const app = $('#app'); if (!app) return;
  document.documentElement.dataset.font = store.get(KEYS.font, 'std');
  if (!state) { app.replaceChildren(h('main', { class: 'content' }, h('div', { class: 'card' }, h('p', { class: 'muted' }, '載入中…')))); return; }
  const y = window.scrollY;
  let screen;
  if (role === 'designer') screen = renderDocScreen(false);
  else if (!(me && me.name)) screen = renderNameEntry();
  else if (route.screen === 'item') screen = renderItemScreen(route.itemId);
  else if (route.screen === 'doc') screen = renderDocScreen(true);
  else screen = renderTabScreen();
  app.replaceChildren(...screen.filter(Boolean));
  document.body.classList.toggle('doc-mode', role !== 'family' || route.screen === 'doc');
  window.scrollTo(0, y);
}

/* ---------- chrome ---------- */
function topbar({ back, title, right }) {
  return h('header', { class: 'topbar' },
    h('div', { class: 'back' }, back ? h('button', { class: 'btn ghost sm', onclick: back.onClick, 'aria-label': back.label }, icon('back'), back.label) : null),
    h('h1', {}, title), h('div', { class: 'right' }, right || null));
}
function renderSaveState(el) {
  let s = saveState.s, msg = saveState.msg;
  if (s === 'idle') { if (!API.configured) { s = 'local'; msg = '尚未連線雲端：修改只留在這台裝置'; } else if (remoteStatus === 'offline') { s = 'error'; msg = '目前連不上雲端，修改會先留在手機，連上後自動同步'; } }
  el.dataset.s = s;
  const map = { idle: '', saving: '儲存中', saved: '已儲存', error: '未同步', local: '未連線', readonly: '檢視' };
  el.replaceChildren(...[s === 'saved' ? icon('check') : (s === 'idle' ? null : icon('cloud')), map[s] || ''].filter(Boolean));
  el.hidden = s === 'idle'; el.title = msg || '';
  el.onclick = () => { if (msg) toast(msg); };
}
function saveStateEl() { const el = h('button', { id: 'saveState', class: 'save-state', type: 'button' }); renderSaveState(el); return el; }
function openTodoCount() { return state.items.reduce((n, i) => n + liveTodos(i).filter(t => !t.done).length, 0) + (state.todos || []).filter(t => !t.done).length + livePrep().filter(p => !p.done).length; }
function openFamilyCount() { return state.items.reduce((n, i) => n + familyTodos(i).filter(t => !t.done).length, 0) + (state.todos || []).filter(t => !t.done && t.for === 'family').length; }
function openDesignerCount() { return state.items.reduce((n, i) => n + designerTodos(i).filter(t => !t.done).length, 0) + (state.todos || []).filter(t => !t.done && t.for !== 'family').length + livePrep().filter(p => !p.done).length; }
function tabbar(active) {
  const tabs = [['list', '清單', 'list'], ['todos', '待辦', 'todo'], ['history', '紀錄', 'history'], ['more', '更多', 'more']];
  const open = attentionList(state.items.filter(i => i.status !== 'skipped')).length;
  return h('nav', { class: 'tabbar', 'aria-label': '主選單' }, h('div', { class: 'inner' }, tabs.map(([id, label, ic]) =>
    h('button', { type: 'button', 'aria-current': active === id ? 'page' : null, onclick: () => go({ screen: 'tab', tab: id }, { keepScroll: true }) }, icon(ic), label, id === 'todos' && open ? h('span', { class: 'badge' }, open > 99 ? '99+' : open) : null))));
}
function toastHost() { return h('div', { class: 'toast-host', id: 'toastHost' }); }
function toast(msg, opts = {}) {
  let host = $('#toastHost'); if (!host) { host = toastHost(); document.body.append(host); }
  clearTimeout(toastTimer);
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  if (opts.undoEntryId) t.append(h('button', { type: 'button', onclick: () => { dispatch({ type: 'restore', entryId: opts.undoEntryId }); host.replaceChildren(); toast('已還原'); } }, '還原'));
  host.replaceChildren(t);
  toastTimer = setTimeout(() => host.replaceChildren(), opts.undoEntryId ? 6000 : 2800);
}

/* ---------- identity ---------- */
function renderNameEntry() {
  const names = knownNames();
  const input = h('input', { class: 'input', type: 'text', placeholder: '例如：爸爸、媽媽、阿華', autocomplete: 'off', maxlength: '20', style: 'font-size:1.25rem', id: 'nameInput' });
  const start = () => { const name = input.value.trim(); if (!name) { input.focus(); toast('請先輸入稱呼'); return; } me = { name, deviceName: (me && me.deviceName) || '' }; store.set(KEYS.me, me); route = { screen: 'tab', tab: 'list' }; render(); window.scrollTo(0, 0); if (!store.get(KEYS.tut)) showTutorial('family'); };
  input.addEventListener('keydown', e => { if (e.key === 'Enter') start(); });
  const main = h('main', { class: 'content welcome' },
    scene('house'),
    h('h1', { class: 'big' }, state.meta.title),
    h('p', { class: 'muted' }, '全家一起用的家電清單。請問怎麼稱呼您？'),
    h('div', { class: 'field' }, input),
    names.length ? h('div', { class: 'row wrap' }, names.map(n => h('button', { class: 'btn sm', type: 'button', onclick: () => { input.value = n; } }, n))) : null,
    h('button', { class: 'btn primary lg block', type: 'button', onclick: start }, '開始使用'));
  setTimeout(() => input.focus(), 50);
  return [grille(), main];
}

/* ---------- tab screens ---------- */
function renderTabScreen() {
  const tab = route.tab || 'list';
  const titles = { list: state.meta.title, todos: '待辦', history: '修改紀錄', more: '更多' };
  const body = { list: renderList, todos: renderTodos, history: renderHistory, more: renderMore }[tab]();
  return [tab === 'list' ? grille() : null, topbar({ title: titles[tab], right: [saveStateEl()] }), h('main', { class: 'content' }, ...body), tabbar(tab), toastHost()];
}
function pendingBanner() {
  if (!pending.length) return null;
  if (saveState.s === 'saving' || saveState.s === 'saved') return null;
  const msg = !API.configured ? '雲端還沒設定好，修改先留在這台裝置。' : (saveState.msg || '稍後會自動再試');
  return h('div', { class: 'banner warn pending-banner' }, icon('warn'), h('div', { class: 'grow' }, `${pending.length} 筆修改還沒存到雲端。`, h('div', { class: 'small', style: 'margin-top:.2rem' }, msg),
    API.configured ? h('div', { class: 'btn-row', style: 'margin-top:.4rem' }, h('button', { class: 'btn sm', type: 'button', onclick: () => { saveDelay = 300; scheduleSave(); saveDelay = 1500; } }, '再試一次')) : null));
}
function tierEstimate(it, tier) {
  const map = { cp: ['高CP值', '替代方案', '家人推薦'], mid: ['高級'], top: ['頂級'] };
  const fixed = it.options.filter(o => o.tier === '指定'); if (fixed.length) return priceValue(effectivePrice(fixed[0]));
  let pool = it.options.filter(o => map[tier].includes(o.tier)); const inStock = pool.filter(o => o.availability === 'in_stock'); if (inStock.length) pool = inStock;
  let vals = pool.map(o => priceValue(effectivePrice(o))).filter(v => v != null);
  if (!vals.length) vals = it.options.map(o => priceValue(effectivePrice(o))).filter(v => v != null);
  return vals.length ? Math.min(...vals) : null;
}
/* 還差幾台、哪一款買不到：這些是動態算的，家人改選之後會自動消失 */
const shortBy = it => picksOf(it).length ? Math.max(0, (it.defaultQty || 1) - pickCount(it)) : 0;
const goneOption = it => { if (['bought', 'installed'].includes(it.status)) return null; const p = realPicks(it).find(x => x.option.availability === 'discontinued'); return p ? p.option : null; };
const shortModel = o => o.model.split(/[（(]/)[0].trim();
function attentionList(active) {
  const out = [];
  active.forEach(it => {
    const go1 = () => go({ screen: 'item', itemId: it.id });
    if (!picksOf(it).length) { out.push({ it, t: `${it.name}：還沒選`, d: '打開看看，喜歡就按「我要這個」', go: go1 }); return; }
    const gone = goneOption(it); if (gone) out.push({ it, t: `${it.name}：要重選 1 台`, d: `${shortModel(gone)} 已經停賣`, go: go1 });
    const n = shortBy(it); if (n) out.push({ it, t: `${it.name}：還差 ${n} 台`, d: `原本說好 ${it.defaultQty} 台，現在選 ${pickCount(it)} 台`, go: go1 });
    familyTodos(it).filter(t => !t.done).forEach(t => out.push({ it, todo: true, t: it.name, d: t.text, go: go1 }));
  });
  (state.todos || []).filter(t => !t.done && t.for === 'family').forEach(t => out.push({ it: null, todo: true, t: '其他', d: t.text, go: () => go({ screen: 'tab', tab: 'todos' }) }));
  return out;
}
/* 要決定的事：一列一件，點了就到那一項 */
function askList(list) {
  return h('div', { class: 'ask-list' }, list.map(x => h('button', { class: 'ask', type: 'button', onclick: x.go }, x.it ? tile(x.it) : null,
    h('span', { class: 'grow' }, h('b', {}, x.t), h('span', { class: 'small' }, x.d)), icon('next', 'arrow'))));
}
function jumpRoom(id) { const el = document.querySelector(`[data-room="${id}"]`); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
const isBought = i => ['bought', 'installed'].includes(i.status);
function renderList() {
  const items = state.items, active = items.filter(i => i.status !== 'skipped'), skipped = items.filter(i => i.status === 'skipped');
  const pickedItems = active.filter(i => picksOf(i).length), bought = active.filter(isBought), choosing = active.length - pickedItems.length;
  let sum = 0, sumBought = 0; pickedItems.forEach(i => { const t = itemTotal(i).sum; sum += t; if (isBought(i)) sumBought += t; });
  const inst = installRange(pickedItems), todo = attentionList(active), toBuy = pickedItems.filter(i => !isBought(i));
  const unpriced = pickedItems.reduce((n, i) => n + realPicks(i).filter(p => priceValue(effectivePrice(p.option)) == null).length, 0);
  const out = [pendingBanner()];
  // --- 首屏：一句現況、一個主按鈕 ---
  const scrollTo = id => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const claim = !active.length ? '還沒有品項' : bought.length === active.length ? '全部買好了！' : todo.length ? `還有 ${todo.length} 件事要決定` : choosing ? `還有 ${choosing} 項沒選` : '都選好了，可以開始買';
  const cta = todo.length ? { l: '看是哪幾件', f: () => scrollTo('todoNow') } : toBuy.length ? { l: `看要買的 ${toBuy.length} 項`, f: () => scrollTo('buyList') } : null;
  const allDone = active.length && bought.length === active.length;
  out.push(h('section', { class: 'hero' }, h('div', { class: 'hero-txt' },
    h('h2', { class: 'h-hero' }, claim),
    h('div', { class: 'steps' }, [['選好', pickedItems.length], ['買好', bought.length]].map(([l, n]) => h('div', { class: 'step' },
      h('div', { class: 'row between' }, h('span', {}, l), h('b', {}, `${n}／${active.length}`)),
      h('div', { class: 'bar', role: 'presentation' }, h('i', { style: `width:${active.length ? Math.round(n / active.length * 100) : 0}%` }))))),
    cta ? h('button', { class: 'btn primary lg block', type: 'button', onclick: cta.f }, cta.l) : null),
    allDone ? scene('done') : houseNav(active, jumpRoom)));
  // --- 要決定的事 ---
  if (todo.length) out.push(h('section', { class: 'card tone-attn', id: 'todoNow' }, h('h2', { class: 'h-sec' }, '先決定這幾件'),
    askList(todo)));
  // --- 要花多少 ---
  out.push(h('section', { class: 'receipt budget-now' }, h('h2', { class: 'h-sec' }, '總共大概多少錢'),
    pickedItems.length ? [h('div', { class: 'big-total' }, inst.n ? fmtWanRange(sum + inst.min, sum + inst.max) : fmtWan(sum)),
      h('div', { class: 'cost-rows' },
        h('div', { class: 'row between' }, h('span', {}, '買機器'), h('b', {}, fmtMoney(sum))),
        inst.n ? h('div', { class: 'row between' }, h('span', {}, '安裝施工（估）'), h('b', {}, fmtWanRange(inst.min, inst.max))) : null,
        sumBought ? h('div', { class: 'row between' }, h('span', {}, '已經買的'), h('b', {}, fmtMoney(sumBought))) : null),
      h('p', { class: 'tiny' }, ['不含木工、泥作', unpriced ? `${unpriced} 款還沒有價格` : '', choosing ? `${choosing} 項還沒選` : '', pickedItems.some(i => shortBy(i) || goneOption(i)) ? '有品項要補選，金額還會變' : ''].filter(Boolean).join('・'))]
      : h('p', { class: 'muted' }, '還沒選商品。到下面打開品項，按「我要這個」就會算給你看。')));
  // --- 三種等級估算：還有沒選的品項才有用 ---
  if (choosing) {
    const est = { cp: 0, mid: 0, top: 0 }; active.forEach(i => ['cp', 'mid', 'top'].forEach(k => { const v = tierEstimate(i, k); if (v != null) est[k] += v * (i.defaultQty || 1); }));
    out.push(fold('全部買便宜的、買好的，各要多少？', h('div', { class: 'stack' },
      h('div', { class: 'summary' }, [['cp', '便宜好用'], ['mid', '中高級'], ['top', '最頂級']].map(([k, l]) => h('div', { class: 'cell' }, h('div', { class: 'v' }, fmtWan(est[k])), h('div', { class: 'k' }, l)))),
      h('p', { class: 'tiny' }, state.budget.note)), { cls: 'card flat' }));
  }
  // --- 品項 ---
  state.rooms.forEach((r, ri) => { const its = active.filter(i => i.roomId === r.id); if (its.length) out.push(h('section', { class: 'stack rooms', 'data-room': r.id, id: ri === 0 ? 'buyList' : null }, roomHeader(r, its.length), h('div', { class: 'room-list' }, its.map(itemRow)))); });
  if (skipped.length) out.push(fold(`這次不買的（${skipped.length}）`, h('div', { class: 'room-list' }, skipped.map(itemRow)), { cls: 'card flat' }));
  out.push(h('p', { class: 'tiny', style: 'text-align:center' }, state.meta.priceNote, prices && prices.checkedAt ? `（PChome：${fmtDateShort(prices.checkedAt)}）` : ''));
  return out;
}
function picksText(it, withPrice) {
  const ps = picksOf(it); if (!ps.length) return '';
  const s = ps.map(p => `${p.option.model.split(/[（(]/)[0].trim()}${p.backup ? '（備案）' : (p.qty > 1 ? ' ×' + p.qty : '')}`).join('、');
  const t = itemTotal(it); return withPrice && t.n ? `${s}　${fmtMoney(t.sum)}` : s;
}
function itemRow(it) {
  const real = realPicks(it), total = itemTotal(it), famOpen = familyTodos(it).filter(t => !t.done).length, n = shortBy(it), gone = goneOption(it), skip = it.status === 'skipped';
  const flags = [isBought(it) ? statusChip(it.status) : null, gone ? chip('要重選', 'warn') : null, n ? chip(`還差 ${n} 台`, 'tag-alert') : null, famOpen ? chip('要決定', 'tag-alert') : null, it.notes.length ? chip(`留言 ${it.notes.length}`, 'tag') : null].filter(Boolean);
  return h('button', { class: 'item-row', type: 'button', onclick: () => go({ screen: 'item', itemId: it.id }) }, tile(it),
    h('div', { class: 'grow' }, h('div', { class: 'ttl' }, h('span', { class: 'title' }, it.name),
        skip ? null : real.length ? h('b', { class: 'cost' }, total.n ? '$' + total.sum.toLocaleString('en-US') : '價格待查') : null),
      h('div', { class: 'sub' }, skip ? '這次不買' : [it.short, real.length ? (pickCount(it) > 1 ? [' ', h('span', { class: 'nowrap' }, `（${pickCount(it)} 台）`)] : null) : [' ', h('span', { class: 'nowrap' }, `（${it.options.length} 個可以挑）`)]]),
      flags.length ? h('div', { class: 'meta' }, flags) : null),
    icon('next', 'arrow'));
}

/* ---------- item detail ---------- */
function renderItemScreen(id) {
  const it = item(id); if (!it) { route = { screen: 'tab', tab: 'list' }; return renderTabScreen(); }
  return [topbar({ back: { label: '返回', onClick: () => go({ screen: 'tab', tab: 'list' }, { keepScroll: true }) }, title: it.name, right: [saveStateEl()] }), h('main', { class: 'content' }, ...renderItemBody(it)), tabbar('list'), toastHost()];
}
function sortedOptions(it) {
  const order = ['指定', '頂級', '高級', '高CP值', '替代方案', '家人推薦'];
  return [...it.options].sort((a, b) => (pickQty(it, a.id) ? -1 : 0) - (pickQty(it, b.id) ? -1 : 0) || (a.id === it.pickOptionId ? -1 : 0) - (b.id === it.pickOptionId ? -1 : 0) || order.indexOf(a.tier) - order.indexOf(b.tier));
}
function setPickQty(it, o, n, msg) { const e = dispatch({ type: 'setPick', itemId: it.id, optionId: o.id, qty: n }); if (e) toast(msg, { undoEntryId: e.id }); }
function stepper(it, o, small) {
  const qty = pickQty(it, o.id);
  return h('div', { class: 'stepper' + (small ? ' sm' : '') },
    h('button', { class: 'btn', type: 'button', 'aria-label': '少一台', onclick: () => setPickQty(it, o, qty - 1, qty - 1 ? `改成 ${qty - 1} 台` : '已移除') }, '−'),
    h('span', { class: 'qty' }, qty, h('small', {}, '台')),
    h('button', { class: 'btn', type: 'button', 'aria-label': '多一台', onclick: () => setPickQty(it, o, qty + 1, `改成 ${qty + 1} 台`) }, '＋'));
}
function pickControls(it, o, editable) {
  if (!editable) return null;
  const qty = pickQty(it, o.id);
  if (!qty) return h('button', { class: 'btn primary block lg', type: 'button', onclick: () => setPickQty(it, o, 1, `已加入「${it.name}」`) }, icon('plus'), '我要這個');
  return h('div', { class: 'qty-bar' }, h('span', { class: 'lbl' }, icon('check'), '已加入・要幾台'), stepper(it, o));
}
/* 品名常把品牌、型號再寫一次，顯示時拿掉重複的 */
const brandShort = o => o.brand.replace(/\s*[\u3400-\u9fff（(＋].*$/, '') || o.brand;
const nameOnly = o => { let n = String(o.name || ''); [o.model, o.brand, brandShort(o), ...o.brand.split(' ').slice(1)].filter(x => x && x.length > 1).forEach(x => { n = n.split(x).join(' '); }); return n.replace(/（\s*）|\(\s*\)/g, '').replace(/\s+/g, ' ').trim(); };
function specList(o) {
  const kv = [['尺寸', o.dims], ['要留的空間', o.cutout], ['用電', o.power], ['重量', String(o.dims || '').includes(o.weight) ? '' : o.weight], ['其他', o.other]].filter(x => x[1]);
  return kv.length ? h('dl', { class: 'kv' }, kv.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])) : null;
}
function renderItemBody(it) {
  const prof = profileOf(role), editable = canEdit(), out = [pendingBanner()], skip = it.status === 'skipped';
  const ps = picksOf(it), total = itemTotal(it), need = shortBy(it), gone = goneOption(it);
  // 1. 這是什麼＋三個重點
  out.push(h('div', { class: 'card intro' }, h('div', { class: 'intro-top ' + (ROOM_TILE[it.roomId] || 'r-entry') }, h('p', { class: 'lead' }, it.plain || it.short), itemArt(it, 'big')),
    (it.keyPoints || []).length && !skip ? h('ul', { class: 'keys' }, it.keyPoints.map(k => h('li', {}, k))) : null));
  // 2. 要買的
  if (ps.length && !skip) {
    out.push(h('section', { class: 'card tone-accent' }, h('h2', { class: 'h-sec' }, isBought(it) ? '我們買的' : '我們要買的'),
      ps.map(p => { const v = priceValue(effectivePrice(p.option)); return h('div', { class: 'pick' },
        h('div', {}, p.backup ? h('div', {}, chip('備案：買不到才買這台', 'tag tag-backup')) : null, h('b', { class: 'mdl' }, `${brandShort(p.option)} ${p.option.model}`), h('div', { class: 'small' }, nameOnly(p.option))),
        h('div', { class: 'row between' }, h('span', { class: 'price' }, !prof.show.price ? '' : v == null ? '價格待查' : fmtMoney(v)), editable ? stepper(it, p.option, true) : h('span', { class: 'chip s-decided' }, `${p.qty} 台`)),
        prof.show.price ? h('div', {}, v != null && p.qty > 1 && !p.backup ? h('span', { class: 'small muted' }, `${p.qty} 台共 ${fmtMoney(v * p.qty)}`) : null, p.option.price && p.option.price.note ? h('div', { class: 'tiny' }, p.option.price.note) : null) : null,
        p.option.availability === 'discontinued' && !isBought(it) ? h('div', { class: 'banner danger small' }, icon('warn'), h('div', {}, '這款買不到了，請在下面「看其他選擇」重選，再把這台按到 0。')) : null,
        prof.show.links && !isBought(it) && p.option.availability !== 'discontinued' ? linkButtons(p.option, true) : null,
        editable && (ps.length > 1 || p.backup) ? h('button', { class: 'linkbtn small', type: 'button', onclick: () => dispatch({ type: 'setPickBackup', itemId: it.id, optionId: p.option.id, backup: !p.backup }) }, p.backup ? '改成要買這台' : '改成備案（先不買）') : null); }),
      total.n && ps.length > 1 ? h('div', { class: 'row between sumline' }, h('b', {}, '合計'), h('span', { class: 'price' }, fmtMoney(total.sum))) : null,
      it.installCost ? h('div', { class: 'row between small sumline' }, h('span', {}, '安裝施工另外估'), h('b', {}, installText(it.installCost))) : null,
      need ? h('div', { class: 'banner warn small' }, icon('info'), h('div', {}, `原本說好 ${it.defaultQty} 台，還差 ${need} 台。同款就按「＋」，或在下面選別款。`)) : null));
  } else if (!skip) out.push(h('div', { class: 'card tone-attn' }, h('b', {}, '還沒選'), h('p', { class: 'small' }, `看下面的選擇，喜歡哪個就按「我要這個」。${(it.defaultQty || 1) > 1 ? `這裡要 ${it.defaultQty} 台，可以買一樣的，也可以各選一台。` : ''}`)));
  // 3. 要我們決定
  if (prof.show.todos) {
    const fam = familyTodos(it), open = fam.filter(t => !t.done);
    if (open.length) out.push(h('section', { class: 'card tone-attn' }, h('h2', { class: 'h-sec' }, '要我們決定'), h('div', { class: 'stack-sm' }, open.map(t => todoRow(t, it.id, editable)))));
  }
  // 4. 進度
  if (!skip && ps.length) out.push(h('section', { class: 'card' }, h('h2', { class: 'h-sec' }, '現在到哪一步？'),
    h('div', { class: 'status-grid' }, ['choosing', 'decided', 'bought', 'installed'].map(st => h('button', { class: 'btn s-' + st, type: 'button', 'aria-pressed': String(it.status === st), disabled: !editable, onclick: () => { if (it.status === st) return; const e = dispatch({ type: 'setStatus', itemId: it.id, status: st }); if (e) toast(`已改為「${STATUS[st].label}」`, { undoEntryId: e.id }); } }, STATUS[st].label)))));
  // 5. 其他選擇：還沒選就攤開，選好了就收起來
  const others = sortedOptions(it).filter(o => !pickQty(it, o.id));
  const addBtn = editable ? h('button', { class: 'btn outline block', type: 'button', onclick: () => openAddProductSheet(it) }, icon('plus'), '自己加一款') : null;
  if (prof.show.options && !skip) {
    if (!ps.length) out.push(h('section', { class: 'stack' }, h('h2', { class: 'h-sec' }, '有這些可以選', h('span', { class: 'count' }, `${others.length} 個`)), others.map(o => optionCard(it, o, { prof, editable })), addBtn));
    else out.push(fold(others.length ? `看其他選擇（${others.length}）` : '想換別款', h('div', { class: 'stack' }, others.map(o => optionCard(it, o, { prof, editable })), addBtn), { open: !!gone, cls: 'card flat' }));
  }
  // 6. 細節，想看再打開
  const more = [];
  if (it.warnings.length) more.push(fold('要注意什麼', h('ul', { class: 'plainlist' }, it.warnings.map(w => h('li', {}, w)))));
  const specs = ps.map(p => ({ p, el: specList(p.option) })).filter(x => x.el);
  if (prof.show.dims && specs.length) more.push(fold('尺寸和規格', h('div', { class: 'stack' }, specs.map(x => h('div', {}, specs.length > 1 ? h('b', {}, shortModel(x.p.option)) : null, x.el)))));
  if (prof.show.price && (it.costNotes.length || it.installCost)) more.push(fold('之後還會花什麼錢', h('ul', { class: 'plainlist' }, it.installCost ? h('li', {}, `安裝施工 ${installText(it.installCost)}：${it.installCost.note || ''}`) : null, it.costNotes.map(c => h('li', {}, c)))));
  const des = designerTodos(it), alerts = alertBlocks(it, prof), note = it.hardReq ? h('p', { class: 'small' }, h('b', {}, '我們的需求：'), it.hardReq) : null;
  if (prof.show.install && (it.install.length || alerts.length || des.length)) more.push(fold('給設計師和水電看的', h('div', { class: 'stack' }, note, alerts, h('div', {}, installList(it.install)), des.length ? h('div', { class: 'stack-sm' }, h('b', {}, '施工待辦'), des.map(t => todoRow(t, it.id, editable))) : null)));
  if (more.length && !skip) out.push(h('section', { class: 'stack-sm' }, h('h2', { class: 'h-sec' }, '想知道更多'), more));
  const reqs = it.requests.filter(r => r.status === 'pending');
  if (reqs.length && prof.show.notes) out.push(h('div', { class: 'card' }, h('h2', { class: 'h-sec' }, '等 Claude 幫忙查'), reqs.map(r => h('div', { class: 'row between' }, h('div', { class: 'grow' }, h('div', {}, r.query || r.url), h('div', { class: 'tiny' }, `${r.who}・${fmtTime(r.ts)}`)), editable ? h('button', { class: 'btn sm', type: 'button', onclick: () => dispatch({ type: 'updateRequest', itemId: it.id, requestId: r.id, patch: { status: 'done' } }) }, '已處理') : null))));
  // 7. 留言
  if (prof.show.notes) out.push(h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h2', { class: 'h-sec' }, '家人留言'), editable ? h('button', { class: 'btn sm', type: 'button', onclick: () => openNoteSheet(it.id) }, icon('plus'), '留言') : null),
    it.notes.length ? h('div', { class: 'stack-sm' }, [...it.notes].reverse().map(n => h('div', { class: 'note' }, h('div', { class: 'row between' }, h('span', { class: 'who' }, n.who), h('span', { class: 'when' }, fmtTime(n.ts, true))), h('div', { class: 'txt' }, n.text), editable && me && n.who === me.name ? h('button', { class: 'linkbtn small', type: 'button', onclick: async () => { if (await confirmDialog({ title: '刪除這則留言？', ok: '刪除', danger: true })) dispatch({ type: 'removeNote', itemId: it.id, noteId: n.id }); } }, '刪除') : null))) : h('p', { class: 'small muted' }, '有想法就寫下來，全家都看得到。')));
  if (editable) out.push(h('div', { class: 'row wrap foot-links' }, skip ? null : h('button', { class: 'linkbtn small', type: 'button', onclick: () => openAddTodoSheet(it.id) }, '新增待辦'),
    h('button', { class: 'linkbtn small', type: 'button', onclick: async () => { if (skip) { dispatch({ type: 'setStatus', itemId: it.id, status: ps.length ? 'decided' : 'choosing' }); return; } if (await confirmDialog({ title: `「${it.name}」這次不買？`, text: '會移到清單最下面，之後隨時可以改回來。', ok: '這次不買' })) { const e = dispatch({ type: 'setStatus', itemId: it.id, status: 'skipped' }); if (e) toast('已移到「這次不買」', { undoEntryId: e.id }); } } }, skip ? '還是要買，放回清單' : '這項不買了')));
  return out;
}
function installList(list, noPrice) {
  const sorted = [...list].sort((a, b) => TAG_ORDER.indexOf(a.tag) - TAG_ORDER.indexOf(b.tag));
  return sorted.map(n => { const t = noPrice ? stripPriceSentences(n.text) : n.text; return t ? h('div', { class: 'inst' }, tagChip(n.tag), h('div', { class: 't' }, t)) : null; });
}
function linkLabel(l) { if (l.label) return l.label; return { momo: 'MOMO 看商品', pchome: 'PChome 看商品', official: '品牌官網', other: '商品頁', 'search-momo': '在 MOMO 搜尋', 'search-pchome': '在 PChome 搜尋' }[l.type] || '連結'; }
function linkBtn(l, small) {
  const cls = { momo: 'lnk-momo', pchome: 'lnk-pchome', official: 'lnk-official', other: 'lnk-other', 'search-momo': 'lnk-search', 'search-pchome': 'lnk-search' }[l.type] || 'lnk-official';
  return h('a', { class: 'btn ' + cls + (small ? ' sm' : ''), href: l.url, target: '_blank', rel: 'noopener noreferrer', title: l.note || '' }, linkLabel(l), icon('ext'));
}
function linkButtons(opt, lean) {
  const links = opt.links || []; const has = t => links.some(l => l.type === t);
  const kw = opt.cmpKeyword || (opt.brand.split(/[ ／]/)[0] + ' ' + opt.model.split(/[（(／＋]/)[0]).trim();
  const su = searchUrls(kw), cu = compareUrls(kw);
  const direct = links.filter(l => !l.type.startsWith('search')); const search = links.filter(l => l.type.startsWith('search'));
  if (lean) return h('div', { class: 'link-row lean' }, (direct.length ? direct.filter((l, i) => l.type === 'other' || direct.findIndex(x => x.type === l.type) === i) : search).slice(0, 2).map(l => { const b = linkBtn(l), t = b.firstChild; if (t && t.nodeType === 3) t.textContent = t.textContent.replace(/\s*看商品$/, ''); return b; }), h('a', { class: 'btn lnk-cmp', href: cu.feebee, target: '_blank', rel: 'noopener noreferrer' }, '比價', icon('ext')));
  if (!has('momo') && !has('search-momo')) search.push({ type: 'search-momo', url: su.momo });
  if (!has('pchome') && !has('search-pchome')) search.push({ type: 'search-pchome', url: su.pchome });
  return h('div', { class: 'stack-sm' },
    direct.length ? h('div', { class: 'link-row' }, direct.map(l => linkBtn(l))) : null,
    h('div', { class: 'link-row' }, search.map(l => linkBtn(l, true)), h('a', { class: 'btn sm lnk-cmp', href: cu.feebee, target: '_blank', rel: 'noopener noreferrer' }, '飛比價格', icon('ext')), h('a', { class: 'btn sm lnk-cmp', href: cu.biggo, target: '_blank', rel: 'noopener noreferrer' }, 'BigGo 比價', icon('ext'))));
}
function priceBlock(o) {
  const p = effectivePrice(o), lp = livePrice(o);
  const note = o.price && o.price.note ? o.price.note.split(/[；;]/)[0] : '';
  return h('div', {},
    h('div', { class: 'row wrap' }, h('span', { class: 'price' }, priceText(p)), p && p.source ? chip(SOURCE_LABEL[p.source] || p.source, 'src') : null, p && p.live ? chip(`今日價 ${fmtDateShort(p.checkedAt)}`, 'live') : (p && p.checkedAt ? h('span', { class: 'tiny' }, fmtDateShort(p.checkedAt) + ' 查') : null)),
    lp && lp.qty === 0 ? h('div', { class: 'tiny', style: 'color:var(--attn)' }, `PChome 今日顯示缺貨`) : null,
    note ? h('div', { class: 'tiny' }, note) : null);
}
function reviewsBlock(o) {
  const r = o.reviews; if (!r || (!(r.praise || []).length && !(r.complaints || []).length)) return null;
  const conf = { high: '多個來源一致', medium: '來源較少', low: '資料不多' }[r.confidence] || '';
  return fold('大家怎麼說' + (conf ? `（${conf}）` : ''), h('div', { class: 'stack-sm small' },
    (r.praise || []).length ? h('div', {}, h('div', { class: 'eyebrow', style: 'color:var(--ok)' }, '好評'), h('ul', {}, r.praise.map(x => h('li', {}, x)))) : null,
    (r.complaints || []).length ? h('div', {}, h('div', { class: 'eyebrow', style: 'color:var(--attn)' }, '抱怨／災情'), h('ul', {}, r.complaints.map(x => h('li', {}, x)))) : null,
    (r.sources || []).length ? h('div', { class: 'tiny' }, '來源：', r.sources.slice(0, 4).map((u, i) => [i ? '、' : '', h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, (() => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return '連結'; } })())])) : null));
}
function optionCard(it, o, { prof, editable }) {
  const qty = pickQty(it, o.id), picked = it.pickOptionId === o.id && !qty && (!picksOf(it).length || !!goneOption(it));   // 選好就不再推薦別台，除非選的那款停賣了
  return h('div', { class: 'opt' + (qty ? ' chosen' : '') + (picked ? ' picked' : '') },
    h('div', { class: 'row wrap' }, picked ? chip('達人推薦', 'pick') : null, tierChip(o.tier), availChip(o.availability), qty ? chip(`已選${qty > 1 ? ' ×' + qty : ''}`, 's-decided') : null),
    h('div', { class: 'model' }, `${o.brand} ${o.model}`),
    nameOnly(o) ? h('div', { class: 'name' }, nameOnly(o)) : null,
    o.highlights && o.highlights.length ? h('ul', { class: 'hl' }, o.highlights.slice(0, 3).map(x => h('li', {}, x))) : null,
    picked && it.pickReason ? h('div', { class: 'pick-reason' }, it.pickReason) : null,
    prof.show.price ? priceBlock(o) : null,
    editable ? pickControls(it, o, editable) : null,
    prof.show.links ? linkButtons(o, true) : null,
    prof.show.dims && specList(o) ? fold('尺寸和規格', specList(o)) : null,
    prof.show.advice ? reviewsBlock(o) : null,
    o.note ? h('div', { class: 'small muted' }, '備註：', o.note) : null,
    editable ? h('div', { class: 'row wrap', style: 'gap:.8rem' }, h('button', { class: 'linkbtn small', type: 'button', onclick: () => openPriceSheet(it, o) }, '回報價格／連結'),
      o.tier === '家人推薦' ? h('button', { class: 'linkbtn small', type: 'button', onclick: async () => { if (await confirmDialog({ title: `移除 ${o.model}？`, text: '紀錄裡還找得到、也可以還原。', ok: '移除', danger: true })) { const e = dispatch({ type: 'removeOption', itemId: it.id, optionId: o.id }); if (e) toast('已移除', { undoEntryId: e.id }); } } }, '從清單移除這個商品') : null) : null);
}
function todoRow(t, itemId, editable, ctx) {
  return h('div', { class: 'check-row', 'data-done': String(!!t.done) },
    h('button', { class: 'toggle', type: 'button', disabled: !editable, 'aria-pressed': String(!!t.done), onclick: () => { const e = dispatch({ type: 'toggleTodo', itemId, todoId: t.id, done: !t.done }); if (e && !t.done) toast('已完成', { undoEntryId: e.id }); } },
      h('span', { class: 'box' }, t.done ? icon('check') : null),
      h('span', {}, h('div', { class: 'label' }, t.text), ctx || t.done ? h('div', { class: 'ctx' }, [ctx, t.done && t.doneBy ? `${t.doneBy} ${fmtTime(t.doneAt)}` : null].filter(Boolean).join('・')) : null)),
    editable ? h('button', { class: 'del', type: 'button', 'aria-label': '刪除', onclick: async () => { if (await confirmDialog({ title: '刪除這個待辦？', text: t.text, ok: '刪除', danger: true })) { const e = dispatch({ type: 'removeTodo', itemId, todoId: t.id }); if (e) toast('已刪除', { undoEntryId: e.id }); } } }, icon('trash')) : h('span', {}));
}
function prepRow(p, editable) {
  return h('div', { class: 'check-row', 'data-done': String(!!p.done) },
    h('button', { class: 'toggle', type: 'button', disabled: !editable, 'aria-pressed': String(!!p.done), onclick: () => { const e = dispatch({ type: 'togglePrep', prepId: p.id, done: !p.done }); if (e && !p.done) toast('已完成', { undoEntryId: e.id }); } },
      h('span', { class: 'box' }, p.done ? icon('check') : null),
      h('span', {}, h('div', { class: 'label' }, p.text), p.done && p.doneBy ? h('div', { class: 'ctx' }, `${p.doneBy} ${fmtTime(p.doneAt)}`) : null)),
    h('span', {}, tagChip(p.trade)));
}

/* ---------- todos ---------- */
function renderTodos() {
  const editable = canEdit(), out = [pendingBanner()];
  const famGroups = [], desGroups = [];
  const general = (state.todos || []);
  const gf = general.filter(t => t.for === 'family'), gd = general.filter(t => t.for !== 'family');
  if (gf.length) famGroups.push({ title: '其他', itemId: null, todos: gf });
  if (gd.length) desGroups.push({ title: '其他', itemId: null, todos: gd });
  state.items.forEach(it => { const f = familyTodos(it), d = designerTodos(it); if (f.length) famGroups.push({ title: it.name, itemId: it.id, todos: f }); if (d.length) desGroups.push({ title: it.name, itemId: it.id, todos: d }); });
  const picks = attentionList(state.items.filter(i => i.status !== 'skipped')).filter(x => !x.todo);
  const famOpen = openFamilyCount() + picks.length, desOpen = openDesignerCount();
  out.push(h('div', { class: 'row between' }, h('div', {}, h('h2', { class: 'h-room' }, '要我們決定'), h('p', { class: 'small muted' }, famOpen ? `還有 ${famOpen} 件` : '都決定好了')), editable ? h('button', { class: 'btn primary', type: 'button', onclick: () => openAddTodoSheet(null) }, icon('plus'), '新增') : null));
  let any = picks.length > 0;
  if (any) out.push(h('section', { class: 'card tone-attn' }, askList(picks)));
  famGroups.forEach(g => { const open = g.todos.filter(t => !t.done); if (open.length) { any = true; out.push(h('section', { class: 'stack' }, h('h2', { class: 'h-sec' }, g.title), h('div', { class: 'stack-sm' }, open.map(t => todoRow(t, g.itemId, editable))))); } });
  if (!any) out.push(h('div', { class: 'card empty' }, scene('done'), h('p', {}, '沒有要決定的事，其他交給設計師和水電。')));
  const desBody = h('div', { class: 'stack' });
  desGroups.forEach(g => { const open = g.todos.filter(t => !t.done); if (open.length) desBody.append(h('section', { class: 'stack' }, h('h2', { class: 'h-sec' }, g.title), h('div', { class: 'stack-sm' }, open.map(t => todoRow(t, g.itemId, editable))))); });
  const prepGroups = [...new Set(livePrep().map(p => p.group))];
  prepGroups.forEach(gn => { const ps = livePrep().filter(p => p.group === gn && !p.done); if (ps.length) desBody.append(h('section', { class: 'stack' }, h('h2', { class: 'h-sec' }, '前置工程・' + gn), h('div', { class: 'stack-sm' }, ps.map(p => prepRow(p, editable))))); });
  out.push(fold(`給設計師／水電（${desOpen}）`, desBody, { cls: 'card flat' }));
  const doneList = [];
  [...famGroups, ...desGroups].forEach(g => g.todos.filter(t => t.done).forEach(t => doneList.push(todoRow(t, g.itemId, editable, g.title))));
  livePrep().filter(p => p.done).forEach(p => doneList.push(prepRow(p, editable)));
  if (doneList.length) out.push(fold(`已完成（${doneList.length}）`, h('div', { class: 'stack-sm' }, doneList), { cls: 'card flat' }));
  return out;
}

/* ---------- history ---------- */
let historyShown = 30;
function renderHistory() {
  const out = [pendingBanner()], editable = canEdit();
  out.push(h('p', { class: 'small muted' }, '每一筆都記下誰、哪台裝置、幾點改的；改錯了可以還原。'));
  const hist = [...state.history].reverse();
  if (!hist.length) out.push(h('div', { class: 'card' }, h('p', { class: 'muted' }, '還沒有任何修改。')));
  const list = h('div', { class: 'card flat' });
  hist.slice(0, historyShown).forEach(e => {
    const isLatest = e === hist[0];
    list.append(h('div', { class: 'hist' }, h('div', { class: 'dot' + (e.restore ? ' restore' : '') }),
      h('div', {}, h('div', { class: 'when' }, fmtTime(e.ts, true)), h('div', { class: 'who' }, `${e.who}・${e.device}`), h('div', { class: 'what' }, e.summary),
        editable && e.changes && e.changes.length ? h('div', { class: 'acts' },
          h('button', { class: 'btn sm', type: 'button', onclick: async () => { if (await confirmDialog({ title: '還原這一筆？', text: e.summary, ok: '還原' })) { const r = dispatch({ type: 'restore', entryId: e.id }); if (r) toast('已還原', { undoEntryId: r.id }); } } }, icon('undo'), '還原'),
          !isLatest ? h('button', { class: 'btn sm', type: 'button', onclick: async () => { const n = state.history.length - state.history.findIndex(x => x.id === e.id); if (await confirmDialog({ title: `回到 ${fmtTime(e.ts, true)} 之前？`, text: `會一次復原 ${n} 筆修改（復原本身也會留下紀錄）。`, ok: '回到這之前', danger: true })) { const r = dispatch({ type: 'restoreTo', entryId: e.id }); if (r) toast(`已復原 ${n} 筆`, { undoEntryId: r.id }); } } }, '回到這之前') : null) : null)));
  });
  out.push(list);
  if (hist.length > historyShown) out.push(h('button', { class: 'btn block', type: 'button', onclick: () => { historyShown += 30; render(); } }, `顯示更多（還有 ${hist.length - historyShown} 筆）`));
  if (API.configured && editable) out.push(h('button', { class: 'btn outline block', type: 'button', onclick: openSnapshotsSheet }, icon('cloud'), '雲端快照'));
  return out;
}

/* ---------- share ---------- */
function baseUrl() { return (state.meta.shareUrl || location.href.split('#')[0].split('?')[0]).trim(); }
function designerToken() {
  if (state.meta.shareToken) return state.meta.shareToken;
  if (canEdit()) { const t = Math.random().toString(36).slice(2, 8); dispatch({ type: 'setMeta', patch: { shareToken: t }, summary: '建立設計師專用連結' }, { silent: true }); return t; }
  return 'view';
}
function shareUrlFor(profileId) { const b = baseUrl(); return profileId === 'designer' ? b + (b.includes('?') ? '&' : '?') + 'd=' + designerToken() : b; }
function shareTextFor(profileId) {
  if (profileId === 'designer') return `${state.meta.title}｜設計與水電需求總表（尺寸、開孔、電壓迴路、給排水、排風）`;
  return `${state.meta.title}\n打開後輸入稱呼，就可以一起選方案、打勾。`;
}
async function shareLink(profileId) {
  const url = shareUrlFor(profileId), text = shareTextFor(profileId);
  if (navigator.share) { try { await navigator.share({ title: state.meta.title, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  await copyText(text + '\n' + url, '已複製連結，可以貼到 LINE');
}
async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg || '已複製'); }
  catch { openSheet({ title: '請全選複製', body: () => h('textarea', { class: 'input', readonly: true, style: 'min-height:7rem', onclick: e => e.target.select() }, text), actions: [{ label: '關閉' }] }); }
}

/* ---------- more ---------- */
function renderMore() {
  const editable = canEdit(), out = [pendingBanner()];
  out.push(h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, '分享給家人'),
    h('input', { class: 'input', value: baseUrl(), readonly: true, onclick: e => e.target.select() }),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => shareLink('family') }, icon('share'), '分享'), h('button', { class: 'btn', type: 'button', onclick: () => copyText(baseUrl(), '已複製網址') }, '複製網址'))));
  out.push(h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, '設計師專用連結'),
    h('p', { class: 'small muted' }, '設計師打開只看到尺寸、開孔、電壓迴路、給排水與排風需求，可直接列印。'),
    h('input', { class: 'input', value: shareUrlFor('designer'), readonly: true, onclick: e => e.target.select() }),
    h('div', { class: 'btn-row' }, h('button', { class: 'btn primary', type: 'button', onclick: () => shareLink('designer') }, icon('share'), '傳給設計師'), h('button', { class: 'btn', type: 'button', onclick: () => copyText(shareUrlFor('designer'), '已複製設計師連結') }, '複製'), h('button', { class: 'btn', type: 'button', onclick: () => go({ screen: 'doc' }) }, '預覽'))));
  out.push(h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, '我是誰'),
    h('div', { class: 'row between' }, h('div', {}, h('div', { style: 'font-size:1.2rem;font-weight:800' }, (me && me.name) || '（尚未設定）'), h('div', { class: 'small muted' }, deviceName())), h('button', { class: 'btn', type: 'button', onclick: openNameSheet }, '變更'))));
  const curFont = store.get(KEYS.font, 'std');
  out.push(h('div', { class: 'card' }, h('div', { class: 'eyebrow' }, '文字大小'), h('div', { class: 'seg' }, [['std', '標準'], ['lg', '大'], ['xl', '特大']].map(([v, l]) => h('button', { class: 'btn', type: 'button', 'aria-pressed': String(curFont === v), onclick: () => { store.set(KEYS.font, v); render(); } }, l)))));
  out.push(h('div', { class: 'card' }, h('div', { class: 'row between' }, h('div', { class: 'eyebrow' }, '操作教學'), h('button', { class: 'btn sm', type: 'button', onclick: () => showTutorial('family') }, icon('book'), '再看一次'))));
  const cloudLabel = !API.configured ? '尚未設定' : ({ ok: '已連線', none: '已連線（尚無資料）', offline: '連不上', unknown: '連線中…' })[remoteStatus] || remoteStatus;
  const reqs = []; state.items.forEach(it => it.requests.filter(r => r.status === 'pending').forEach(r => reqs.push({ it, r })));
  out.push(fold('雲端與備份', h('div', { class: 'stack' },
    h('div', { class: 'kv' }, h('dt', {}, '狀態'), h('dd', {}, cloudLabel), h('dt', {}, '最後同步'), h('dd', {}, lastSyncAt ? fmtTime(lastSyncAt, true) : '—'), h('dt', {}, '版本'), h('dd', {}, `第 ${state.rev} 版`), h('dt', {}, '未同步'), h('dd', {}, pending.length ? `${pending.length} 筆` : '無'), h('dt', {}, '家庭代碼'), h('dd', {}, API.code ? '已設定' : '未設定')),
    h('div', { class: 'btn-row' }, API.configured ? h('button', { class: 'btn sm', type: 'button', onclick: () => { pollRemote(); toast('已重新同步'); } }, '重新同步') : null, h('button', { class: 'btn sm', type: 'button', onclick: askFamilyCode }, API.code ? '更改家庭代碼' : '輸入家庭代碼'), h('button', { class: 'btn sm', type: 'button', onclick: downloadBackup }, '下載備份'), API.configured ? h('button', { class: 'btn sm', type: 'button', onclick: openSnapshotsSheet }, '雲端快照') : null),
    h('div', { class: 'row', style: 'margin-top:.3rem' }, h('input', { class: 'input grow', id: 'apiInput', value: store.get(KEYS.api, '') || '', placeholder: '連線網址（通常不用改）' }), h('button', { class: 'btn sm', type: 'button', onclick: () => { const v = $('#apiInput').value.trim(); if (v) store.set(KEYS.api, v); else store.del(KEYS.api); location.reload(); } }, '套用')),
    reqs.length ? h('div', {}, h('div', { class: 'eyebrow' }, `請 Claude 幫忙查（${reqs.length}）`), reqs.map(({ it, r }) => h('div', { class: 'note' }, h('div', { class: 'who' }, it.name), h('div', { class: 'txt' }, r.query || r.url), h('div', { class: 'when' }, `${r.who}・${fmtTime(r.ts, true)}`)))) : null,
    h('p', { class: 'tiny' }, `${state.meta.title} v${APP_VERSION}・${state.meta.priceNote}`),
    h('button', { class: 'linkbtn', type: 'button', onclick: async () => { if (await confirmDialog({ title: '重設這台裝置？', text: '會清掉這台裝置記住的稱呼與家庭代碼（雲端資料不受影響）。', ok: '重設', danger: true })) { [KEYS.me, KEYS.font, KEYS.code, KEYS.tut, KEYS.tut + '_designer'].forEach(k => store.del(k)); location.reload(); } } }, '重設這台裝置')), { cls: 'card flat' }));
  return out;
}
async function downloadBackup() {
  const json = JSON.stringify(state, null, 2); const filename = `homechecklist-backup-${todayIso()}.json`;
  try { const blob = new Blob([json], { type: 'application/json' }); const a = h('a', { href: URL.createObjectURL(blob), download: filename }); document.body.append(a); a.click(); a.remove(); toast('已下載備份'); return; } catch (e) { console.warn(e); }
  openSheet({ title: '備份資料', body: () => h('textarea', { class: 'input', readonly: true, style: 'min-height:12rem;font-size:.8rem' }, json), actions: [{ label: '關閉' }] });
}

/* ---------- designer document ---------- */
function renderDocScreen(preview) {
  const p = profileOf('designer');
  const right = [h('button', { class: 'btn ghost sm no-print', type: 'button', onclick: () => window.print() }, icon('print'), '列印')];
  if (!preview) right.push(h('button', { class: 'btn ghost sm no-print', type: 'button', onclick: openDesignerMoreSheet, 'aria-label': '更多' }, icon('more'), '更多'));
  const back = preview ? { label: '返回', onClick: () => go({ screen: 'tab', tab: 'more' }) } : null;
  return [preview ? null : grille(), topbar({ back, title: '需求總表', right }), h('main', { class: 'content' }, ...renderDoc(p)), toastHost()];
}
function renderDoc(p) {
  const out = [], items = state.items.filter(i => i.status !== 'skipped'), decided = items.filter(i => picksOf(i).length);
  const noPrice = !p.show.price, txt = t => noPrice ? stripPriceSentences(t) : t;
  out.push(h('div', { class: 'doc' }, h('div', { class: 'doc-head' }, h('h2', {}, state.meta.title), h('p', { class: 'muted' }, state.meta.subtitle),
    h('p', { class: 'small muted', style: 'margin-top:.3rem' }, `規格查證 ${String(state.meta.researchedAt || '').replace(/-/g, '/')}・清單更新 ${fmtTime(state.updatedAt, true)}・已決定 ${decided.length}／${items.length} 項`))));
  const allVerify = items.flatMap(i => verifyPoints(i, p).map(v => Object.assign({ item: i.name, it: i }, v)));
  /* 這塊最重要，預設展開；但十幾條攤在最上面會擋住後面全部內容，所以讀完可以收起來 */
  if (allVerify.length) out.push(h('div', { class: 'doc' }, fold(h('span', { class: 'dsum' }, icon('info'), h('b', {}, `施工前必須確認（${allVerify.length} 項）`)),
    h('div', { class: 'verify verify-top' },
      h('p', { class: 'small' }, '以下是目前查到的規格互相矛盾、或原廠沒公開的數字。發包與開孔前請先向廠商確認，不要直接照本文件施工。'),
      h('div', { class: 'vlist' }, allVerify.map(v => h('div', { class: 'vrow' }, tile(v.it), h('div', { class: 'grow' }, h('b', {}, v.item), v.tag ? [' ', chip(v.tag, 'tag')] : null, h('div', {}, v.text)))))), { open: true, cls: 'verify-fold' })));
  const allTol = items.flatMap(i => tolerancePoints(i, p).map(v => Object.assign({ item: i.name }, v)));
  if (allTol.length) out.push(h('div', { class: 'doc' }, fold(h('span', { class: 'dsum' }, icon('pin'), h('b', {}, `預留彈性（${allTol.length} 項實務提醒）`)),
    h('div', { class: 'tol tol-top' },
      h('p', { class: 'small' }, '規格書上塞得下，現場不一定裝得進去。以下位置請不要照最小尺寸抓，留一點可調整的餘裕。'),
      h('ul', {}, allTol.map(v => h('li', {}, h('b', {}, v.item), v.tag ? [' ', chip(v.tag, 'tag')] : null, ' ', v.text)))))));
  out.push(h('div', { class: 'banner info no-print' }, icon('info'), h('div', { class: 'small' }, '點品項看尺寸、開孔、電源和安裝須知；最下面是全屋前置工程。內容會更新，列印前請重新整理。')));
  out.push(houseNav(items, jumpRoom));
  if (p.show.install) {
    const volt = t => { const v = String(t || '').match(/(110|220)\s*V/i), w = String(t || '').match(/(\d{2,4})\s*W/); return v ? v[1] + 'V' + (w ? `・${w[1]}W` : '') : /電池/.test(t || '') ? '充電電池' : '—'; };
    const quick = items.map(i => { const o = chosenOption(i); const ins = installForProfile(i, p).notes; const tags = [...new Set(ins.map(n => n.tag))]; const powerNote = ins.find(n => n.tag === '電'); const chips = [chip('電 ' + volt((o && o.power) || (powerNote && powerNote.text)), 'tag tag-電')]; ['水', '排水', '排風', '搬運'].forEach(t => { if (tags.includes(t)) chips.push(tagChip(t)); }); return h('div', { class: 'quick' }, tile(i), h('div', { class: 'grow' }, h('b', {}, i.name, (i.defaultQty || 1) > 1 || pickCount(i) > 1 ? h('span', { class: 'tiny' }, ` ×${pickCount(i) || i.defaultQty}`) : null), h('div', { class: 'tiny' }, o ? picksText(i, false) : '未決定'), h('div', { class: 'row wrap', style: 'gap:.3rem;margin-top:.25rem' }, chips))); });
    // 需求總表是「一眼掃過」用的，完整內容就在下方各品項，所以設計師版只取每條的第一句
    const gist = s => { const first = String(s || '').split(/[；。]/)[0].trim(); return first.length > 60 ? first.slice(0, 60) + '…' : first; };
    const brief = p.show.extras === false;
    const rows = items.map(i => { const o = chosenOption(i); const ins = installForProfile(i, p).notes;
      const byTag = t => { const parts = ins.filter(n => t.includes(n.tag)).map(n => txt(n.text)).filter(Boolean);
        return (brief ? parts.map(gist) : parts).filter(Boolean).join('；'); }; return h('tr', {}, h('td', {}, h('b', {}, i.name), h('div', { class: 'tiny' }, o ? picksText(i, false) : '未決定')), h('td', {}, pickCount(i) || i.defaultQty || 1, shortBy(i) ? h('div', { class: 'tiny' }, `原訂 ${i.defaultQty}`) : null), h('td', {}, byTag(['電'])), h('td', {}, byTag(['水', '排水'])), h('td', {}, byTag(['排風'])), h('td', {}, [o && o.cutout, byTag(['尺寸', '搬運'])].filter(Boolean).join('；'))); });
    out.push(h('div', { class: 'doc' }, h('h3', { class: 'h-room' }, '需求總表'), h('div', { class: 'card flat only-narrow' }, quick, h('p', { class: 'tiny', style: 'margin-top:.4rem' }, '速覽；完整內容見下方各品項。')),
      h('p', { class: 'tiny only-wide', style: 'margin:-.4rem 0 .2rem' }, '速覽；每個品項的完整尺寸、開孔與安裝須知見下方。'), h('div', { class: 'table-wrap only-wide' }, h('table', { class: 'ctable' }, h('thead', {}, h('tr', {}, h('th', {}, '品項'), h('th', {}, '數量'), h('th', {}, '電'), h('th', {}, '給水／排水'), h('th', {}, '排風'), h('th', {}, '尺寸／預留／搬運'))), h('tbody', {}, rows)))));
  }
  out.push(h('div', { class: 'doc foldbar no-print' }, foldToggleBtn()));
  const docEl = h('div', { class: 'doc' });
  state.rooms.forEach(r => { const its = items.filter(i => i.roomId === r.id); if (!its.length) return; const roomEl = h('div', { class: 'room', 'data-room': r.id }, h('h3', {}, r.name, h('span', { class: 'small muted', style: 'font-weight:500;font-family:var(--sans)' }, `${its.length} 項`))); its.forEach(i => roomEl.append(docItem(i, p))); docEl.append(roomEl); });
  out.push(docEl);
  if (p.show.prep) {
    const groups = [...new Set(livePrep().map(x => x.group))];
    out.push(h('div', { class: 'doc' }, h('h3', { class: 'h-room' }, '全屋前置工程清單'), groups.map(gn => {
      const ps = livePrep().filter(x => x.group === gn);
      const trades = [...new Set(ps.map(x => x.trade))];
      return fold(h('span', { class: 'dsum' }, h('b', {}, gn), h('span', { class: 'tiny' }, `${ps.length} 條`), trades.map(t => tagChip(t))),
        h('ul', {}, ps.map(x => h('li', { style: x.done ? 'color:var(--ink-3);text-decoration:line-through' : '' }, tagChip(x.trade), ' ', x.text))));
    })));
    const w = state.meta.water; if (w) out.push(h('div', { class: 'card flat' }, h('div', { class: 'eyebrow' }, '自來水水質（官方一手數據）'), h('p', {}, `${w.plant}，採樣 ${w.sampledAt}：總硬度 ${w.hardness} mg/L（${w.grade}）、TDS ${w.tds}、pH ${w.ph}。`), h('p', { class: 'small muted' }, w.note)));
  }
  out.push(h('p', { class: 'tiny', style: 'text-align:center' }, `產生時間 ${fmtTime(nowIso(), true)}`));
  return out;
}
function alertBlocks(it, p) {
  const out = [], vps = verifyPoints(it, p), tps = tolerancePoints(it, p);
  const list = arr => h('ul', {}, arr.map(v => h('li', {}, v.tag ? chip(v.tag, 'tag') : null, ' ', v.text)));
  if (vps.length) out.push(h('div', { class: 'verify' }, h('div', { class: 'vhead' }, icon('info'), '施工前必須確認'), list(vps)));
  if (tps.length) out.push(h('div', { class: 'tol' }, h('div', { class: 'vhead' }, icon('pin'), '預留彈性（實務提醒）'), list(tps)));
  return out;
}
function foldToggleBtn() {
  const b = h('button', { class: 'btn sm ghost', type: 'button' }, '全部展開');
  b.onclick = () => { const ds = [...document.querySelectorAll('.doc details.fold:not(.hidden-notes)')];
    const open = !ds.every(d => d.open); ds.forEach(d => { d.open = open; }); b.textContent = open ? '全部收合' : '全部展開'; };
  return b;
}
function docItem(i, p) {
  const ps = picksOf(i), noPrice = !p.show.price, txt = t => noPrice ? stripPriceSentences(t) : t;
  const lean = p.show.extras === false;   // 設計師版：只留施工要用的東西
  const el = h('div', { class: 'ditem' });
  if (i.hardReq) el.append(h('p', { class: 'small' }, h('b', {}, '屋主需求：'), i.hardReq));
  alertBlocks(i, p).forEach(b => el.append(b));
  const optBlock = (opt, label, qty) => {
    const rows = []; const hl = p.show.highlights === false ? [] : (opt.highlights || []).map(txt).filter(Boolean);
    if (p.show.dims) {
      const fields = lean ? [['尺寸', opt.dims], ['開孔／預留', opt.cutout], ['電源', opt.power], ['重量', opt.weight]]
                          : [['尺寸', opt.dims], ['開孔／預留', opt.cutout], ['電源', opt.power], ['重量', opt.weight], ['其他', opt.other]];
      fields.forEach(([k, v]) => { const t = txt(v); if (!t) return;
        if (lean && k === '重量' && String(opt.dims || '').includes(t)) return;   // 尺寸欄已經寫過就別再列一次
        rows.push([k, t]); });
    }
    if (p.show.price) rows.push(['價格', priceText(effectivePrice(opt))]);
    return h('div', {}, h('div', { style: 'font-weight:800' }, label ? label + '：' : '', `${opt.brand} ${opt.model}`, qty > 1 ? ` ×${qty}` : '', lean ? null : [' ', tierChip(opt.tier)], lean || ps.length || i.pickOptionId !== opt.id ? null : [' ', chip('達人推薦', 'pick')]), txt(nameOnly(opt)) ? h('div', { class: 'small muted' }, txt(nameOnly(opt))) : null,
      hl.length ? h('ul', { class: 'small muted', style: 'margin:.2rem 0' }, hl.map(x => h('li', {}, x))) : null,
      rows.length ? h('table', {}, h('tbody', {}, rows.map(([k, v]) => h('tr', {}, h('th', {}, k), h('td', {}, v))))) : null, p.show.links ? linkButtons(opt) : null);
  };
  if (ps.length) ps.forEach(pk => el.append(optBlock(pk.option, pk.backup ? '備案（買不到首選才用）' : '選定', pk.backup ? 1 : pk.qty)));
  else if (p.show.options && i.options.length) { el.append(h('div', { class: 'small muted' }, '尚未決定，候選方案：')); sortedOptions(i).forEach(opt => el.append(optBlock(opt))); }
  else el.append(h('div', { class: 'small muted' }, '尚未決定型號'));
  if (p.show.install && i.install.length) {
    const ins = installForProfile(i, p);
    if (ins.notes.length) el.append(h('div', {}, h('div', { class: 'eyebrow', style: 'margin-top:.3rem' }, '安裝須知'), installList(ins.notes, noPrice)));
    if (ins.hidden.length && !lean) el.append(h('details', { class: 'fold hidden-notes no-print' },
      h('summary', {}, `已隱藏 ${ins.hidden.length} 句其他候選機型的說明`),
      h('ul', { class: 'small muted' }, ins.hidden.map(x => h('li', {}, tagChip(x.tag), ' ', x.text)))));
  }
  if (p.show.advice && txt(i.advice)) el.append(h('div', {}, h('div', { class: 'eyebrow', style: 'margin-top:.3rem' }, '建議'), h('p', { class: 'small' }, txt(i.advice))));
  const warns = p.show.reviews === false ? [] : i.warnings.map(txt).filter(Boolean); if (warns.length && (p.show.advice || p.show.install)) el.append(h('ul', { class: 'small', style: 'color:var(--attn)' }, warns.map(w => h('li', {}, w))));
  if (p.show.price && i.costNotes.length) el.append(h('div', {}, h('div', { class: 'eyebrow', style: 'margin-top:.3rem' }, '費用參考'), h('ul', { class: 'small' }, i.costNotes.map(c => h('li', {}, c)))));
  if (p.show.notes && i.notes.length) el.append(h('div', {}, h('div', { class: 'eyebrow', style: 'margin-top:.3rem' }, '家人留言'), i.notes.map(n => h('div', { class: 'note' }, h('span', { class: 'who' }, n.who), ' ', h('span', { class: 'when' }, fmtTime(n.ts, true)), h('div', { class: 'txt' }, n.text)))));
  const dt = designerTodosFor(i, p); if (p.show.todos && dt.todos.length) el.append(h('div', {}, h('div', { class: 'eyebrow', style: 'margin-top:.3rem' }, '待確認／待施工'), h('ul', { class: 'small' }, dt.todos.map(t => h('li', { style: t.done ? 'text-decoration:line-through;color:var(--ink-3)' : '' }, t.text)))));
  if (dt.hidden.length && !lean) el.append(h('details', { class: 'fold hidden-notes no-print' },
    h('summary', {}, `已隱藏 ${dt.hidden.length} 條待辦（家人已拍板或屬其他候選機型）`),
    h('ul', { class: 'small muted' }, dt.hidden.map(x => h('li', {}, chip(x.tag, 'tag'), ' ', x.text)))));
  /* 摘要列就要看得出「這項是什麼、選了哪台、有沒有雷」，不展開也能一路掃下去 */
  const sum = h('span', { class: 'dsum' }, tile(i), h('b', {}, i.name),
    h('span', { class: 'tiny' }, ps.length ? picksText(i, false) : '未決定'),
    ps.length ? (pickCount(i) > 1 ? chip(`共 ${pickCount(i)} 台`, 'tag') : null) : ((i.defaultQty || 1) > 1 ? chip(`建議 ${i.defaultQty} 台`, 'tag') : null),
    
    hasAlerts(i) ? chip('需確認', 'tag tag-alert') : null,
    lean ? null : statusChip(i.status));
  return fold(sum, el, { cls: 'ditem-fold' });
}

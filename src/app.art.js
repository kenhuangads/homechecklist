/* ===================== Artwork: 家電小圖、鐵窗花、透天厝 =====================
   平塗、無描邊。顏色都走 --art-*（styles.css），深色模式只換底色不換圖。 */
const ITEM_ART = (() => {
  const v = n => `var(--art-${n})`;
  const r = (x, y, w, hh, rx, f, o) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${rx}" fill="${v(f)}"${o ? ` opacity="${o}"` : ''}/>`;
  const c = (x, y, rad, f) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${v(f)}"/>`;
  const p = (d, f, o) => `<path d="${d}" fill="${v(f)}"${o ? ` opacity="${o}"` : ''}/>`;
  const l = (d, f, w) => `<path d="${d}" fill="none" stroke="${v(f)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const drop = (x, y, f) => p(`M${x} ${y}c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z`, f);
  return {
    hood: p('M20 46h24l7 14H13z', 's', .55) + r(24, 6, 16, 22, 2, 'steel2') + p('M20 26h24l12 14H8z', 'steel') + r(6, 39, 52, 8, 3, 'd') + c(27, 43, 1.6, 's') + c(32, 43, 1.6, 'm') + c(37, 43, 1.6, 'm'),
    ih: r(4, 22, 56, 32, 6, 'd') + c(20, 38, 11, 'a') + c(20, 38, 7, 'd') + c(20, 38, 3, 'a') + c(44, 36, 8, 'steel2') + c(44, 36, 5, 'd') + r(37, 48, 14, 2.5, 1.2, 's') + l('M14 16c-3-4 3-5 0-9M22 16c-3-4 3-5 0-9', 'steel2', 3),
    oven: r(12, 50, 7, 6, 2, 'd') + r(45, 50, 7, 6, 2, 'd') + r(5, 12, 54, 40, 7, 'a') + r(10, 18, 34, 28, 4, 'd') + r(13, 38, 28, 2.5, 1, 'steel2') + p('M17 37c0-9 20-9 20 0z', 's') + c(51.5, 22, 3.2, 'm') + c(51.5, 32, 3.2, 'm') + c(51.5, 42, 3.2, 's'),
    microwave: r(4, 14, 56, 38, 6, 'p') + r(9, 19, 35, 28, 4, 'm') + r(18, 29, 14, 13, 3, 'a') + l('M32 32h3a2 2 0 0 1 0 6h-3', 'a', 2.5) + l('M23 26c-2-2 1-2 0-4M28 26c-2-2 1-2 0-4', 'steel2', 1.8) + r(48, 20, 8, 5, 1.5, 's') + c(50, 32, 1.7, 'm') + c(55, 32, 1.7, 'm') + c(50, 38, 1.7, 'm') + c(55, 38, 1.7, 'm') + r(48, 43, 8, 3, 1.5, 'm'),
    freezer: r(18, 57, 6, 4, 1, 'd') + r(40, 57, 6, 4, 1, 'd') + r(14, 4, 36, 54, 6, 'w') + r(14, 38, 36, 2, 0, 'steel') + r(43, 24, 3, 11, 1.5, 'd') + r(43, 43, 3, 8, 1.5, 'd') + l('M27 13v16M20 17l14 8M34 17l-14 8', 'b', 3),
    dishwasher: r(8, 6, 48, 52, 6, 'steel') + r(8, 6, 48, 12, 6, 'steel2') + c(16, 12, 2, 's') + r(38, 10.5, 12, 3, 1.5, 'w') + r(14, 23, 36, 29, 4, 'd') + c(25, 38, 8, 'w') + c(25, 38, 4.5, 'b') + c(38, 38, 8, 'w') + c(38, 38, 4.5, 'k'),
    water_dispenser: r(10, 54, 24, 6, 3, 'd') + l('M22 54V24a11 11 0 0 1 22 0v4', 'steel2', 7) + r(12, 34, 12, 5, 2.5, 'a') + drop(44, 33, 'b') + p('M36 50h17l-2 10H38z', 'w') + p('M37 54h15l-1.200 6H38z', 'b'),
    softener: r(8, 10, 21, 50, 10, 'b') + r(11, 4, 15, 9, 3, 'd') + r(12, 26, 13, 12, 3, 'w') + r(34, 26, 23, 34, 5, 'm') + r(32, 23, 27, 6, 3, 'p') + l('M26 9h18v12', 'steel2', 3.5) + c(42, 48, 3, 'w') + c(49, 45, 3, 'w') + c(47, 52, 3, 'w'),
    toilet: r(43, 4, 8, 30, 4, 'steel') + p('M10 32h40c0 11-6 16-13 18v10H20V50c-6-2-10-8-10-18z', 'w') + p('M37 50v10h-6V51z', 'steel') + r(7, 28, 46, 6, 3, 'steel2') + p('M20 6l2 5 5 2-5 2-2 5-2-5-5-2 5-2z', 's') + c(31, 20, 2, 's'),
    bath_heater: r(6, 8, 52, 20, 7, 'w') + r(12, 14, 26, 2.5, 1.2, 'steel2') + r(12, 19, 26, 2.5, 1.2, 'steel2') + c(48, 18, 4, 'a') + l('M18 36c-5 5 5 8 0 15M32 36c-5 6 5 10 0 20M46 36c-5 5 5 8 0 15', 'a', 4),
    water_heater: l('M23 48v12', 'b', 5) + l('M41 48v12', 'a', 5) + r(13, 4, 38, 46, 7, 'steel') + r(22, 10, 20, 9, 2.500, 'd') + r(26, 13, 7, 3, 1, 's') + p('M32 23c2 6 9 8 9 15a9 9 0 0 1-18 0c0-4 3-5 4-9 2 1 3 2 3 4 2-3 3-6 2-10z', 'a') + p('M32 34c2 3 4 4 4 7a4 4 0 0 1-8 0c0-3 3-4 4-7z', 's'),
    towel_rack: l('M12 6v52M52 6v52', 'd', 4.500) + l('M12 14h40M12 28h40M12 42h40M12 54h40', 'steel2', 4) + r(20, 11, 24, 33, 3, 'k') + r(20, 34, 24, 4, 0, 'a'),
    tv: r(20, 52, 24, 5, 2.500, 'd') + r(29, 44, 6, 10, 0, 'd') + r(3, 8, 58, 39, 5, 'd') + r(7, 12, 50, 31, 2, 'sky') + c(44, 21, 5, 's') + p('M7 36c10-10 18-8 26-1 8-6 16-6 24 0v6a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z', 'g'),
    soundbar: r(4, 36, 56, 15, 7.500, 'd') + c(14, 43.5, 3, 'steel2') + c(23, 43.5, 3, 'steel2') + c(41, 43.5, 3, 'steel2') + c(50, 43.5, 3, 'steel2') + c(32, 43.5, 1.8, 's') + l('M24 26V11l16-3v15', 'a', 3.500) + c(20.5, 26, 4.500, 'a') + c(36.500, 23, 4.500, 'a'),
    robot_vacuum: r(12, 4, 40, 20, 6, 'steel2') + r(18, 9, 28, 4, 2, 'd') + c(32, 38, 22, 'd') + c(32, 38, 19, 'w') + c(32, 32, 7, 'steel2') + c(32, 32, 4, 'd') + r(24, 46, 16, 3, 1.500, 'g'),
    door_lock: r(12, 3, 40, 58, 4, 'g') + r(17, 8, 30, 20, 2, 'w', .22) + r(17, 34, 14, 21, 2, 'w', .22) + r(34, 18, 13, 34, 6, 'd') + c(38, 25, 1.300, 'm') + c(43, 25, 1.300, 'm') + c(38, 30, 1.300, 'm') + c(43, 30, 1.300, 'm') + r(29, 38, 15, 5, 2.500, 's'),
    ac_living: r(4, 12, 56, 23, 7, 'w') + r(10, 27, 44, 3.500, 1.700, 'steel2') + c(50, 19, 2, 'g') + l('M18 42c-4 4 4 6 0 11M32 42c-4 5 4 8 0 15M46 42c-4 4 4 6 0 11', 'b', 4),
    dehumidifier_living: c(21, 58, 3, 'd') + c(43, 58, 3, 'd') + r(14, 5, 36, 51, 8, 'w') + r(20, 11, 24, 2.500, 1.200, 'steel2') + r(20, 16, 24, 2.500, 1.200, 'steel2') + r(20, 42, 24, 9, 3, 'sky') + drop(32, 22, 'b'),
    _: p('M8 22l24-12 24 12-24 12z', 's') + p('M8 22l24 12v24L8 46z', 'o') + p('M56 22L32 34v24l24-12z', 'o', .7) + p('M20 16l24 12v8l-4-2v-4L16 18z', 'm')
  };
})();
function svgEl(html, cls) { const s = h('span', { class: cls, 'aria-hidden': 'true' }); s.innerHTML = html; return s; }
function itemArt(it, cls) { return svgEl(`<svg viewBox="0 0 64 64">${ITEM_ART[it.id] || ITEM_ART._}</svg>`, 'iart' + (cls ? ' ' + cls : '')); }
function scene(name, cls) { return svgEl(SCENES[name] || '', 'scene' + (cls ? ' ' + cls : '')); }
/* 鐵窗花：老透天的窗，當頁首的識別 */
function grille() {
  return svgEl('<svg preserveAspectRatio="xMidYMid slice"><defs><pattern id="gr" width="92" height="46" patternUnits="userSpaceOnUse"><g fill="none" stroke="var(--grille-line)" stroke-width="2.600"><path d="M0 0h92M0 46h92M46 0v46M0 0v46"/><circle cx="23" cy="23" r="9"/><path d="M23 0v14M23 32v14M0 23h14M32 23h14"/><path d="M50 4l38 38M88 4 50 42"/><path d="M69 9l14 14-14 14-14-14z"/></g><circle cx="69" cy="23" r="4" fill="var(--art-s)"/></pattern></defs><rect width="100%" height="46" fill="url(#gr)"/></svg>', 'grille no-print');
}
/* 透天厝：點房間就跳到那一區。水在屋頂水塔，衛浴在樓上，其他在一樓（示意，不是平面圖） */
function houseNav(items, jump) {
  const need = new Set(attentionList(items).map(x => x.it && x.it.id));
  const room = r => {
    const its = items.filter(i => i.roomId === r.id); if (!its.length) return null;
    const n = role === 'family' ? its.filter(i => need.has(i.id)).length : 0;
    return h('button', { class: `hroom r-${r.id}`, type: 'button', 'aria-label': `${r.name}，${its.length} 項${n ? `，${n} 項要決定` : ''}`, onclick: () => jump(r.id) },
      h('span', { class: 'hname' }, r.name, n ? h('i', { class: 'hdot' }, n) : null), h('span', { class: 'hitems' }, its.map(i => itemArt(i))));
  };
  const pick = ids => state.rooms.filter(r => ids.includes(r.id)).map(room).filter(Boolean);
  const known = ['water', 'bath', 'hvac', 'kitchen', 'living', 'entry'], up = pick(['bath', 'hvac']), down = [...pick(['kitchen', 'living', 'entry']), ...state.rooms.filter(r => !known.includes(r.id)).map(room).filter(Boolean)];
  return h('nav', { class: 'house no-print', 'aria-label': '點房間看家電' },
    h('div', { class: 'roof' }, svgEl('<svg viewBox="0 0 360 90" preserveAspectRatio="xMidYMax meet"><circle cx="318" cy="26" r="17" fill="var(--art-s)"/><path d="M18 62a13 13 0 0 1 6-24 20 20 0 0 1 37-5 16 16 0 0 1 23 10 10 10 0 0 1 0 19z" fill="var(--art-w)" opacity=".9"/></svg>', 'sky'), pick(['water'])),
    h('div', { class: 'eave' }), h('div', { class: 'walls' }, up.length ? h('div', { class: 'floor' }, up) : null, down.length ? h('div', { class: 'floor f1' }, down) : null), h('div', { class: 'ground' }));
}

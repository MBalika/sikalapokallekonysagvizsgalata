/* ===== Síkalapok állékonyságvizsgálata – alap UI ===== */
const EN = (document.documentElement.lang || '').toLowerCase().startsWith('en');   // angol változat (en.html): tizedespont, angol sortörés-őr és elválasztás
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const fmt = (v, d = 0) => { const s = (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('hu-HU', { minimumFractionDigits: d, maximumFractionDigits: d }); return (EN ? s.replace(',', '.') : s).replace('-', '−'); };   // angolul is szóközös ezres tagolás, tizedespont; valódi mínuszjel
function H(tag, attrs = {}, html) { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
const css = (name, el = document.documentElement) => getComputedStyle(el).getPropertyValue(name).trim();
function fillRange(r) { const p = (r.value - r.min) / (r.max - r.min) * 100; r.style.setProperty('--p', p + '%'); }
function bindRange(id, onInput, fmtFn) {
  const r = document.getElementById(id); if (!r) return null; const out = document.querySelector(`[data-out="${id}"]`);
  const upd = () => { fillRange(r); if (out) out.textContent = fmtFn ? fmtFn(+r.value) : (r.dataset.fmt ? fmt(+r.value, +r.dataset.fmt) : r.value) + (r.dataset.u || ''); onInput && onInput(+r.value); };
  r.addEventListener('input', upd); upd(); return r;
}
function seg(container, onPick) { const el = typeof container === 'string' ? document.getElementById(container) : container; if (!el) return; el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !el.contains(b)) return; $$('button', el).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); onPick(b.dataset.v, b); }); }
// HiDPI vászon: logikai méret (w×h), visszaad: ctx
// vászon: alsó index jelölés „H_d”, „R_{p;d}” – a fillText/measureText index-tudatos
function richCtx(ctx) {
  if (ctx.__rich) return ctx; ctx.__rich = true;
  const ofill = ctx.fillText.bind(ctx), omeas = ctx.measureText.bind(ctx);
  const parse = (s) => { const out = []; let i = 0, buf = ''; while (i < s.length) { const ch = s[i]; if (ch === '_' && i + 1 < s.length) { if (buf) { out.push({ t: buf, k: 0 }); buf = ''; } if (s[i + 1] === '{') { const j = s.indexOf('}', i + 2); out.push({ t: s.slice(i + 2, j < 0 ? s.length : j), k: 1 }); i = j < 0 ? s.length : j + 1; } else { out.push({ t: s[i + 1], k: 1 }); i += 2; } continue; } buf += ch; i++; } if (buf) out.push({ t: buf, k: 0 }); return out; };
  const fsz = () => { const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font); return m ? +m[1] : 14; };
  const sub = (f, z) => f.replace(/(\d+(?:\.\d+)?)px/, (z * 0.66).toFixed(2) + 'px');
  const width = (parts, f, z) => { let w = 0; for (const p of parts) { if (p.k) { ctx.font = sub(f, z); w += omeas(p.t).width + 1; ctx.font = f; } else w += omeas(p.t).width; } return w; };
  ctx.fillText = (s, x, y, mw) => { s = String(s); if (s.indexOf('_') < 0) return ofill(s, x, y, mw);
    const parts = parse(s), f = ctx.font, z = fsz(), W = width(parts, f, z), al = ctx.textAlign, bl = ctx.textBaseline;
    let cx = al === 'center' ? x - W / 2 : (al === 'right' || al === 'end') ? x - W : x; const dy = bl === 'top' || bl === 'hanging' ? z * 0.5 : bl === 'middle' ? z * 0.3 : z * 0.2;
    ctx.textAlign = 'left'; for (const p of parts) { if (p.k) { ctx.font = sub(f, z); ofill(p.t, cx + 0.5, y + dy); cx += omeas(p.t).width + 1; ctx.font = f; } else { ofill(p.t, cx, y); cx += omeas(p.t).width; } } ctx.textAlign = al; };
  ctx.measureText = (s) => { s = String(s); if (s.indexOf('_') < 0) return omeas(s); return { width: width(parse(s), ctx.font, fsz()) }; };
  return ctx;
}
function hiCanvas(cv, w, h) { const dpr = Math.min(2, devicePixelRatio || 1); cv.width = w * dpr; cv.height = h * dpr; const g = richCtx(cv.getContext('2d')); g.setTransform(dpr, 0, 0, dpr, 0, 0); return g; }
// sortörés-őr: képlet, szám + mértékegység, jelölés soha ne törjön meg (NBSP / U+202F / U+2011)
const NB = '\u00A0', NN = '\u202F', UNITS = 'kN/m³|kN/m²|kN/m|kNm|kPa|MPa|MNm|MN|mBf|m²|m³|mm|cm|km|kN|m|°|%|db';
const G_OPS = /\s([=≤≥<>≈×±→+−\/])\s/g, G_DOT = /\s·\s(?![A-Za-zÁÉÍÓÖŐÚÜŰáéíóöőúüű]{3})/g, G_RAT = /(\d)\s:\s(\d)/g, G_UNIT = new RegExp('(\\d)\\s(' + UNITS + ')(?![A-Za-z0-9áéíóöőúüűÁÉÍÓÖŐÚÜŰ])', 'g'), G_FN = /(^|[\s(])(tg|ctg|sin|cos|tan|kb\.|pl\.|ill\.|ún\.|max\.|min\.|e\.g\.|i\.e\.|approx\.|cf\.|No\.)\s/g, G_ART = EN ? /(^|[\s(“‘\u2060])(a|an|the|A|An|The|&) (?=\S)/g : /(^|[\s(„\u2060])(a|az|s|e|egy|és|A|Az|Egy) (?=\S)/g, G_NUM = EN ? /(^|[\s(])(two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|forty|fifty|hundred|thousand|first|second|third|fourth|fifth|both|each|several|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|First|Second|Third|Fourth|Fifth|Both|Each|Several)\s/g : /(^|[\s(])(két|kettő|három|négy|öt|hat|hét|nyolc|kilenc|tíz|tizenkét|húsz|harminc|száz|ezer|első|második|harmadik|negyedik|ötödik|mindkét|néhány|Két|Három|Négy|Öt|Hat|Hét|Nyolc|Kilenc|Tíz|Első|Második|Harmadik|Negyedik|Ötödik|Mindkét|Néhány)\s/g, G_DIGW = /(\d)\s(?=[a-záéíóöőúüű]{2,})/g, G_THOU = /(\d)\s(\d{3})(?!\d)/g, G_ID = /\b(DA|EN|MSZ EN|STR|GEO)-(\d)/g;
function guardText(root = document.body) {
  if (!root) return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement && !n.parentElement.closest('script,style,textarea,code,pre,option') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  let n; const todo = []; while ((n = w.nextNode())) todo.push(n);
  for (const nd of todo) { const t0 = nd.nodeValue; if (!/[\s-]/.test(t0)) continue;
    let t = t0.replace(G_OPS, NB + '$1' + NB).replace(G_OPS, NB + '$1' + NB).replace(G_DOT, NB + '·' + NB).replace(G_RAT, '$1' + NB + ':' + NB + '$2').replace(/-([a-záéíóöőúüű]{1,5})(?=[\s.,;:!?)]|$)/g, '\u2011$1').replace(/\(([^\s()]{1,12}) /g, '(' + '$1' + NB).replace(G_UNIT, '$1' + NB + '$2').replace(G_FN, '$1$2' + NB).replace(G_ART, '$1$2' + NB).replace(G_ART, '$1$2' + NB).replace(G_NUM, '$1$2' + NB).replace(G_DIGW, '$1' + NB).replace(G_THOU, '$1\u202F$2').replace(G_ID, '$1\u2011$2');
    t = t.replace(/([0-9A-Za-zÀ-ž½⅓⅔¼¾])–([0-9A-Za-zÀ-ž½⅓⅔¼¾])/g, '$1\u2060–\u2060$2');
    t = t.replace(/^\s([=≤≥<>≈×±→+−])/, NB + '$1').replace(/([=≤≥<>≈×±→+−])\s$/, '$1' + NB);
    if (t !== t0) nd.nodeValue = t; }
}
// összetartozó szócsoportok: felsorolás-tagok (· és ; között), rövid zárójeles részek, szakkifejezések egy egységben
const BLOCKSEL = 'p,li,td,th,dd,dt,figcaption,h2,h3,h4,label,.w>div,.expl,.sub,.ro span,.opt,.tf,.small,.note,.lead,.vi span,.case p';
const TERMS = ['kedvező esetleges', 'kedvezőtlen esetleges', 'kedvező állandó', 'kedvezőtlen állandó', 'esetleges teher', 'esetleges hatás', 'állandó teher', 'esetleges felborító', 'kritikus állapotbeli', 'drénezetlen nyírószilárdság', 'belső mag', 'belső magon', 'hasznos szélesség', 'hasznos alapfelület', 'passzív földellenállás', 'aktív földnyomás', 'tervezési érték', 'tervezési értéke', 'karakterisztikus érték', 'karakterisztikus értéke', 'parciális tényező', 'általános állékonyság', 'tervezési módszer', 'nemzeti melléklet', 'globális biztonság', 'talpfeszültség', 'nyomott hossz'];
const TERM_RX = new RegExp('(' + TERMS.map(x => x.replace(/ /g, '\\s')).join('|') + ')', 'gi');
function groupGuard(block) {
  const nodes = []; const w = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null); let n; while ((n = w.nextNode())) { const pe = n.parentElement; if (!pe || pe.closest('script,style,textarea,code,pre') || pe.closest(BLOCKSEL) !== block) continue; nodes.push(n); }
  if (!nodes.length) return;
  // csomóponthatáron átnyúló kötés: „… és a <b>szó</b>” – a rövid szó nem maradhat a sor végén
  for (let i = 0; i < nodes.length - 1; i++) { const a = nodes[i], b = nodes[i + 1]; if ((EN ? /(^|[\s(“‘\u2060\u00A0])(a|an|the|A|An|The|e\.g\.|i\.e\.|approx\.) $/ : /(^|[\s(„\u2060\u00A0])(a|az|s|e|egy|és|A|Az|Egy|pl\.|kb\.|ill\.|ún\.) $/).test(a.nodeValue) && /^\S/.test(b.nodeValue)) a.nodeValue = a.nodeValue.slice(0, -1) + NB; }
  const full = nodes.map(x => x.nodeValue).join(''); if (full.length < 8) return;
  const mark = new Uint8Array(full.length);
  const fs = parseFloat(getComputedStyle(block).fontSize) || 16, cpl = (block.clientWidth || 600) / (0.5 * fs);
  const SEG = Math.max(14, Math.min(38, Math.round(cpl * 0.42))), PAR = Math.max(12, Math.min(24, Math.round(cpl * 0.3)));
  const markSpaces = (a, b) => { for (let i = a; i < b; i++) if (full[i] === ' ') mark[i] = 1; };
  // felsorolás-tagok
  const sepRx = / · |; | – /g; let last = 0, m; const segs = [];
  while ((m = sepRx.exec(full))) { segs.push([last, m.index]); last = m.index + m[0].length; } segs.push([last, full.length]);
  if (segs.length > 1) for (const [a, b] of segs) { const txt = full.slice(a, b).trim(); if (txt.length && txt.length <= SEG) markSpaces(a, b); }
  // rövid zárójeles részek
  const parRx = new RegExp('\\([^()]{1,' + PAR + '}\\)', 'g'); while ((m = parRx.exec(full))) markSpaces(m.index, m.index + m[0].length);
  // szakkifejezések
  TERM_RX.lastIndex = 0; while ((m = TERM_RX.exec(full))) markSpaces(m.index, m.index + m[0].length);
  // címke: rövid érték („hiány: 6345 kN”)
  const lab = /([A-Za-zÀ-ž]{3,}):\s(\S{1,12})(?=\s|$)/g; while ((m = lab.exec(full))) markSpaces(m.index, m.index + m[0].length);
  let pos = 0; for (const nd of nodes) { const v = nd.nodeValue; let out = '', ch = false; for (let i = 0; i < v.length; i++) { if (mark[pos + i] && v[i] === ' ') { out += NB + WJ; ch = true; } else out += v[i]; } if (ch) nd.nodeValue = out; pos += v.length; }
}
// elválasztás (magyar minták, Hyphenopoly): csak sorkizárt blokkokban; összetartozó csoportba (NBSP+WJ) nem kerül lágy kötőjel
const WJ = '\u2060', SHY = '\u00AD', ZW = /\u200B/g;
const JSEL = 'main p, main li, main dd, main figcaption, main .note, main .eq .w > div, main .verdict, main .fb, footer p';
const NOHY = 'sub,sup,code,pre,script,style,button,label,output,td,th,.nw,.formula,.eq .f,.hud,.lbl3';
let HYPH = null;
function hyphBlock(block) {
  if (!HYPH) return; const w = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null); let n;
  while ((n = w.nextNode())) { const v0 = n.nodeValue; if (v0.length < 6) continue; const pe = n.parentElement; if (!pe || pe.closest(NOHY)) continue;
    // idempotens: a korábbi futásokból maradt nulla szélességű szóközöket eltávolítjuk, újat nem teszünk be
    const v = v0.replace(ZW, ''); const out = v.split(' ').map(tok => {
      if (tok.indexOf(SHY) >= 0 || tok.length < 6) return tok;
      if (tok.indexOf(WJ) >= 0) { if (tok.length <= 16) return tok; const k = tok.lastIndexOf(WJ); const last = tok.slice(k + 1); return /^[\p{L}]{6,}/u.test(last) ? tok.slice(0, k + 1) + HYPH(last) : tok; }
      return tok.split(NB).map(p => p.length >= 6 && /^[\p{L}]/u.test(p) ? HYPH(p) : p).join(NB); }).join(' ').replace(ZW, '');
    if (out !== v0) n.nodeValue = out; }
}
function hyphAll(root) { if (!HYPH || !root.querySelectorAll) return; const list = root.matches && root.matches(JSEL) ? [root] : []; list.push(...root.querySelectorAll(JSEL)); const anc = root.closest && root.closest(JSEL); if (anc) list.push(anc); list.forEach(hyphBlock); }
function guardAll(root) { guardText(root); const list = root.matches && root.matches(BLOCKSEL) ? [root] : []; root.querySelectorAll && list.push(...root.querySelectorAll(BLOCKSEL)); list.forEach(groupGuard); hyphAll(root); }
addEventListener('DOMContentLoaded', () => { const H = window.Hyphenopoly; if (!H || !H.hyphenators) return; const pr = H.hyphenators[EN ? 'en-gb' : 'hu']; if (!pr) return; pr.then((f) => { HYPH = (t) => f(t, '.hyphenate'); hyphAll(document.body); if (MO) MO.takeRecords(); }).catch(() => {}); });
let MO = null;
window.U = { EN, DEC: EN ? '.' : ',', $, $$, clamp, lerp, fmt, H, css, bindRange, fillRange, seg, hiCanvas, richCtx, guardText, guardAll };
document.addEventListener('DOMContentLoaded', () => { guardAll(document.body); let pend = new Set(), sch = false;
  // a saját módosításaink által keltett változásokat eldobjuk (takeRecords), így az őr nem hívhatja meg önmagát újra és újra
  MO = new MutationObserver((ms) => { for (const m of ms) pend.add(m.target.nodeType === 3 ? m.target.parentNode : m.target); if (!sch) { sch = true; requestAnimationFrame(() => { sch = false; const L = [...pend]; pend = new Set(); L.forEach((e) => { if (!e || !e.isConnected) return; const b = e.closest ? (e.closest(BLOCKSEL) || e) : e; guardAll(b); }); MO.takeRecords(); }); } }); MO.observe(document.body, { childList: true, subtree: true, characterData: true }); });

// --- téma ---
(function theme() {
  const root = document.documentElement; let saved = null; try { saved = localStorage.getItem('sk-theme'); } catch (e) { }
  if (saved && !root.hasAttribute('data-theme')) root.setAttribute('data-theme', saved);
  const btn = $('#themeBtn'); if (!btn) return;
  const isDark = () => root.getAttribute('data-theme') ? root.getAttribute('data-theme') === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const label = () => { btn.textContent = isDark() ? 'Világos téma' : 'Sötét téma'; };
  btn.addEventListener('click', () => { const t = isDark() ? 'light' : 'dark'; root.setAttribute('data-theme', t); try { localStorage.setItem('sk-theme', t); } catch (e) { } label(); dispatchEvent(new Event('themechange')); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { label(); dispatchEvent(new Event('themechange')); });
  label();
})();
// nyelvváltó (HU | EN): a választást megjegyezzük, és az olvasott fejezetnél folytatjuk a másik nyelvű oldalon
(function langSwitch() {
  const sw = document.getElementById('langSw'), KEY = 'alap-pos'; const hh = () => { const t = $('.top'), l = $('.ledger'); return (t ? t.offsetHeight : 0) + (l ? l.offsetHeight : 0); };
  if (sw) sw.addEventListener('click', () => {
    try { localStorage.setItem('alap-lang', EN ? 'hu' : 'en'); } catch (e) { }
    const H0 = hh(); let best = null; document.querySelectorAll('main [id]').forEach((n) => { if (n.closest('svg')) return; const r = n.getBoundingClientRect(); if (r.height && r.top <= H0 + 1 && r.bottom > H0) best = n; });
    try { sessionStorage.setItem(KEY, JSON.stringify({ id: best ? best.id : '', off: best ? H0 - best.getBoundingClientRect().top : 0, y: scrollY, t: Date.now() })); } catch (e) { }
    sw.setAttribute('href', (EN ? './' : 'en') + (best ? '#' + best.id : ''));
  });
  let p = null; try { p = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (e) { }
  if (p && Date.now() - p.t < 20000) { if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const go = () => { const n = p.id && document.getElementById(p.id); const y = n ? n.getBoundingClientRect().top + scrollY - hh() + p.off : p.y; scrollTo({ top: Math.max(0, y), behavior: 'instant' }); };
    requestAnimationFrame(go); addEventListener('load', () => { go(); setTimeout(go, 600); }, { once: true }); }
})();
// ugrópontok: a célfejezet címe pontosan a ragadós fejléc + igazolólap alá kerüljön (a magasságuk képernyőnként más)
(function stickyOffset() {
  const hd = $('.top'), lg = $('.ledger'); if (!hd) return;
  const set = () => { const h = hd.offsetHeight + (lg ? lg.offsetHeight : 0); document.documentElement.style.scrollPaddingTop = (h + 8) + 'px'; document.documentElement.style.setProperty('--stk', h + 'px'); if (lg) lg.style.top = hd.offsetHeight + 'px';
    // a fejezet felső térközét átugorjuk: a fejezetcím közvetlenül a sáv alatt jelenik meg
    $$('.chap[id]').forEach((sec) => { const pt = parseFloat(getComputedStyle(sec).paddingTop) || 0; sec.style.scrollMarginTop = -Math.max(0, pt - 12) + 'px'; }); };
  set(); addEventListener('resize', set, { passive: true }); addEventListener('load', set);
  if (window.ResizeObserver) new ResizeObserver(set).observe(hd);
})();
(function totop() { const b = $('.totop'); if (!b) return; addEventListener('scroll', () => b.classList.toggle('on', scrollY > 900), { passive: true }); b.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' })); })();

// --- témaválasztó sáv: a négy vizsgálati téma, az éppen olvasott kiemelve ---
window.LEDGER = { set() {} };
(function topics() {
  const links = $$('.ledger .lc'); if (!links.length) return;
  const secs = links.map((a) => document.querySelector(a.getAttribute('href')));
  let raf = 0; const upd = () => { raf = 0; const lg = $('.ledger'), y = (lg ? lg.getBoundingClientRect().bottom : 120) + 40;
    links.forEach((a, i) => { const r = secs[i] && secs[i].getBoundingClientRect(); const on = !!r && r.top <= y && r.bottom > y; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }); };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true }); addEventListener('resize', upd); upd();
})();

// --- videók ---
const VIDEOS = {
  v1: { t: 'Elcsúszás az alapsíkon', s: 'drénezett és drénezetlen eset, δ, 0,4·V<sub>d</sub>, földellenállás', d: '2:39', k: 'k1' },
  v2: { t: 'Felborulás és külpontosság', s: 'EQU-tényezők, forgáspont, B/6 és B/3, élfeszültség', d: '2:45', k: 'k2' },
  v3: { t: 'Felúszás', s: 'UPL, talajvízszint, túlnyújtás, horgony, leszívás, elárasztás', d: '2:51', k: 'k3' },
  v4: { t: 'Általános állékonyság', s: 'csúszólap, lamellák, DA-3, víz, hazai esetek', d: '2:36', k: 'k4' },
  v5: { t: 'Összefoglaló és kvíz', s: 'négy határállapot egy telephelyen, tervezési módszerek, kvíz', d: '2:43', k: 'k5' },
};
window.VIDEOS = VIDEOS;
(function videos() {
  const modal = $('#vmodal'); if (!modal) return; const frame = $('.frame', modal), title = $('.mh span', modal);
  let last = null;
  const open = (k, from) => { const v = VIDEOS[k]; if (!v) return; last = from; window.dispatchEvent(new Event('sims:pause')); title.textContent = v.t; frame.innerHTML = ''; frame.appendChild(H('iframe', { src: `video/${EN ? 'en/' : ''}${k}.html#autoplay`, title: v.t, allow: 'autoplay; fullscreen', allowfullscreen: 'true', webkitallowfullscreen: 'true' })); modal.classList.add('on'); document.body.style.overflow = 'hidden'; $('#vclose').focus(); };
  const close = () => { modal.classList.remove('on', 'max'); $('#vfs').textContent = 'Teljes képernyő'; frame.innerHTML = ''; document.body.style.overflow = ''; if (last) last.focus(); setTimeout(() => window.dispatchEvent(new Event('sims:resume')), 60); };
  $('#vclose').addEventListener('click', close); modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('on')) close(); });
  addEventListener('message', (e) => { if (e.data === 'vclose') close(); });
  // teljes képernyő: szabványos API (Safari-előtaggal); ha nincs (iPhone), a modális ablak tölti ki a képernyőt
  const maxOn = (on) => { modal.classList.toggle('max', on); $('#vfs').textContent = on ? 'Kisebb nézet' : 'Teljes képernyő'; };
  const toggleFS = () => {
    const fe = document.fullscreenElement || document.webkitFullscreenElement;
    if (fe) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (modal.classList.contains('max')) { maxOn(false); return; }
    const f = $('iframe', frame), req = f && (f.requestFullscreen || f.webkitRequestFullscreen);
    if (!req) { maxOn(true); return; }
    try { const pr = req.call(f); if (pr && pr.catch) pr.catch(() => maxOn(true)); } catch (e) { maxOn(true); }
  };
  $('#vfs').addEventListener('click', toggleFS);
  addEventListener('message', (e) => { if (e.data === 'vfs' && modal.classList.contains('on')) toggleFS(); });
  $$('.vcard[data-video]').forEach(c => { const v = VIDEOS[c.dataset.video]; c.classList.add(v.k); c.innerHTML = `<div class="vthumb"><img src="img/thumb-${c.dataset.video}.jpg" alt="" loading="lazy"><div class="pl"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="#fff"/></svg></div><span class="d">${v.d}</span></div><div class="vi"><b>${v.t}</b><span>${v.s}</span></div>`; });
  $$('.vlink[data-video]').forEach(b => { const v = VIDEOS[b.dataset.video]; b.innerHTML = `<i aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z" fill="#fff"/></svg></i>Videó: ${v.t} (${v.d})`; });
  $$('[data-video]').forEach(b => b.addEventListener('click', () => open(b.dataset.video, b)));
})();

// --- kvízmotor ---
function quiz(el, items) {
  if (!el) return; let i = 0; const res = items.map(() => null), pick = items.map(() => null);
  const body = H('div'); el.appendChild(body); const dots = $('.dots', el);
  const draw = () => {
    body.innerHTML = '';
    if (i >= items.length) { const ok = res.filter(x => x === true).length; body.appendChild(H('div', { class: 'qres' }, `<span class="muted">Eredmény</span><b>${ok} / ${items.length}</b><p class="muted">${ok === items.length ? 'Hibátlan.' : ok >= items.length * .6 ? 'Jó eredmény – a hibás válaszok magyarázatát érdemes újraolvasni.' : 'Olvasd át újra a fejezetet, és próbáld meg még egyszer.'}</p><div class="qnav" style="justify-content:center"><button data-a="restart">Újrakezdés</button></div>`)); }
    else {
      const it = items[i]; const q = H('div', {}, `<div class="qn">${i + 1}. kérdés a ${items.length}-ből</div><div class="qt">${it.q}</div>`);
      const opts = H('div', { class: 'opts' }); it.o.forEach((o, k) => { const b = H('button', { class: 'opt' }, `<span class="kk">${'ABCD'[k]}</span><span>${o}</span>`); b.addEventListener('click', () => answer(k, opts, q)); opts.appendChild(b); });
      q.appendChild(opts); q.appendChild(H('div', { class: 'expl' }, it.e)); body.appendChild(q);
      body.appendChild(H('div', { class: 'qnav' }, `<button class="sec" data-a="prev" ${i === 0 ? 'disabled' : ''}>Előző</button><button data-a="next" ${res[i] === null ? 'disabled' : ''}>${i === items.length - 1 ? 'Eredmény' : 'Következő'}</button>`));
      if (res[i] !== null) reveal(opts, q, pick[i]);
    }
    if (dots) dots.innerHTML = items.map((_, k) => `<i class="${res[k] === true ? 'ok' : res[k] === false ? 'no' : ''} ${k === i ? 'cur' : ''}"></i>`).join('');
  };
  const reveal = (opts, q, picked) => { const it = items[i]; $$('.opt', opts).forEach((b, k) => { b.disabled = true; if (k === it.a) b.classList.add('ok'); else if (k === picked) b.classList.add('no'); }); $('.expl', q).classList.add('on'); };
  const answer = (k, opts, q) => { if (res[i] !== null) return; res[i] = k === items[i].a; pick[i] = k; reveal(opts, q, k); $('[data-a="next"]', el).disabled = false; if (dots) dots.children[i].className = (res[i] ? 'ok' : 'no') + ' cur'; };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'next') i++; else if (a === 'prev') i = Math.max(0, i - 1); else if (a === 'restart') { i = 0; res.fill(null); pick.fill(null); } draw(); });
  draw();
}
// --- igaz/hamis ---
function trueFalse(grid, items, scoreEl) {
  if (!grid) return; let done = 0, ok = 0;
  const upd = () => { const pct = done ? Math.round(ok / done * 100) : 0; scoreEl.innerHTML = `<b>${ok}</b> helyes a megválaszolt <b>${done}</b>-ből (összesen ${items.length})${done === items.length ? ` – ${pct >= 90 ? 'kiváló, mehetsz vizsgázni!' : pct >= 75 ? 'jó eredmény.' : 'nézd át a hibás állításokat.'}` : ''}`; };
  items.forEach((it, k) => {
    const c = H('div', { class: 'tf' }, `<div class="st"><span class="no">${k + 1}.</span>${it.s}</div><div class="bt"><button data-v="1">Igaz</button><button data-v="0">Hamis</button></div><div class="fb">${it.e}</div>`);
    c.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || c.dataset.done) return; c.dataset.done = 1; done++; const right = (b.dataset.v === '1') === it.t; if (right) ok++; c.classList.add(right ? 'ok' : 'no'); $$('button', c).forEach(x => { if ((x.dataset.v === '1') === it.t) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); x.disabled = true; }); upd(); });
    grid.appendChild(c);
  });
  upd();
  const r = $('#tfReset'); if (r) r.onclick = () => { grid.innerHTML = ''; trueFalse(grid, items, scoreEl); };
}
// --- melyik határállapot? (osztályozó) ---
function sorter(el, items) {
  if (!el) return; const names = ['Elcsúszás', 'Felborulás', 'Felúszás', 'Általános'];
  items.forEach(it => {
    const c = H('div', { class: 'scard' }, `<div>${it.s}</div><div class="sb">${names.map((n, k) => `<button class="k${k + 1}" data-k="${k}">${n}</button>`).join('')}</div><div class="why">${it.e}</div>`);
    c.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || c.dataset.done) return; c.dataset.done = 1; const right = +b.dataset.k === it.a; c.classList.add(right ? 'ok' : 'no'); $$('button', c).forEach((x, k) => { x.disabled = true; x.style.opacity = k === it.a ? 1 : 0.35; if (k === it.a) x.style.background = 'var(--k)', x.style.color = '#fff'; }); });
    el.appendChild(c);
  });
}
addEventListener('DOMContentLoaded', () => {
  const D = window.DATA; if (!D) return;
  quiz($('#q1'), D.q1); quiz($('#q2'), D.q2); quiz($('#q3'), D.q3); quiz($('#q4'), D.q4); quiz($('#q5'), D.q5); quiz($('#q6'), D.q6);
  trueFalse($('#tfgrid'), D.tf, $('#tfscore')); sorter($('#sorter'), D.sorter);
});

/* ---------- Sorkizárási tartalék (formázás skill): ha egy sorkizárt blokkban a szóközök túl szélesek
   (≥ 1 db > 1,15 em, vagy ≥ 2 db > 0,9 em), a blokk balra zárt lesz (.rag). Csak osztályt vált, szöveget nem. ---------- */
/* RAG3 – lyukas sorkizárt blokk tartaléka (formázás skill): (1) ha a szép tördelés (text-wrap: pretty) lyukas,
   előbb sima tördeléssel (text-wrap: wrap, .twr) próbálja – a blokk sorkizárt marad; (2) csak ha így is lyukas,
   balra zárt lesz (.rag). Az összetartozó egységek (NBSP/U+2060 kötések) érintetlenek maradnak.
   Idempotens: a döntést szélesség + szöveg szerint megjegyzi, ismételt futáskor nem mér újra. */
const RAG3 = (() => {
  try { const st = document.createElement('style'); st.textContent = '.twr{text-wrap:wrap!important}'; document.head.appendChild(st); } catch (e) {}
  const memo = new WeakMap();
  const sig = (el) => el.textContent;   // a teljes szöveg (az elválasztás után is újramér)
  function bad(el, strict) {
    const fs = parseFloat(getComputedStyle(el).fontSize) || 16; const all = document.createRange(); all.selectNodeContents(el); const rs = all.getClientRects(); if (rs.length < 2) return false;
    let lastTop = -1e9; for (const r of rs) if (r.width && r.top > lastTop) lastTop = r.top; let big = 0, mid = 0;
    // sima tördelésnél (strict): egy nem utolsó, nagyon rövid sor (pl. hosszú, nem törhető képlet előtt) is rossz – a sorokat
    // függőleges átfedés szerint vonjuk össze, így az alsó/felső index nem számít külön sornak; <br>-es blokknál nem vizsgáljuk
    if (strict && !el.querySelector('br')) { const L = []; for (const r of rs) { if (!r.width || !r.height) continue; let l = L.find((q) => Math.min(q.b, r.bottom) - Math.max(q.t, r.top) > 0.5 * Math.min(q.b - q.t, r.height));
      if (!l) L.push({ t: r.top, b: r.bottom, l: r.left, r: r.right }); else { l.t = Math.min(l.t, r.top); l.b = Math.max(l.b, r.bottom); l.l = Math.min(l.l, r.left); l.r = Math.max(l.r, r.right); } }
      L.sort((a, b) => a.t - b.t); for (let i = 0; i < L.length - 1; i++) if (L[i].r - L[i].l < el.clientWidth * 0.35) return true; }
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const t = n.nodeValue; for (let i = 0; i < t.length; i++) { const c = t[i]; if (c !== ' ' && c !== '\u00A0') continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (!b.width || b.top >= lastTop - 2) continue; if (b.width > fs * 1.15) big++; else if (b.width > fs * 0.9) mid++; } }
    return big > 0 || mid >= 2;
  }
  function check(el) {
    if (!el || !el.isConnected || !el.offsetParent) return;
    const w = el.clientWidth, s = sig(el), m = memo.get(el);
    if (m && m.w === w && m.s === s) { el.classList.toggle('twr', m.res === 'twr'); el.classList.toggle('rag', m.res === 'rag'); return; }
    el.classList.remove('rag', 'twr'); let res = 'ok';
    if (getComputedStyle(el).textAlign === 'justify' && bad(el)) { el.classList.add('twr'); res = 'twr'; if (bad(el, true)) { el.classList.remove('twr'); el.classList.add('rag'); res = 'rag'; } }
    memo.set(el, { w, s, res });
  }
  return { check };
})();

const RAG = (() => {
  const SEL = 'main p, main li, main dd, main figcaption, main .note, main .lead, main .small, main .verdict, footer p';
  function holes(el, fs) {
    const all = document.createRange(); all.selectNodeContents(el); const rs = Array.from(all.getClientRects()); if (rs.length < 2) return false;
    const lastTop = Math.max(...rs.map(r => r.top)); let big = 0, mid = 0;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const t = n.nodeValue; for (let i = 0; i < t.length; i++) { if (t[i] !== ' ' && t[i] !== '\u00A0') continue; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (!b.width || b.top >= lastTop - 2) continue; if (b.width > fs * 1.15) big++; else if (b.width > fs * 0.9) mid++; } }
    return big > 0 || mid >= 2;
  }
  function check(el) { if (el.offsetParent) RAG3.check(el); }
  const run = () => { document.querySelectorAll(SEL).forEach(e => { if (e.offsetParent) check(e); }); window.__ragDone = true; };
  let tm = 0; const later = (ms) => { clearTimeout(tm); tm = setTimeout(run, ms); };
  addEventListener('resize', () => later(250)); document.addEventListener('click', () => later(150));
  return { run, later };
})();

addEventListener('DOMContentLoaded', () => { RAG.later(700); setTimeout(() => RAG.run(), 2600); const H = window.Hyphenopoly; const HK = EN ? 'en-gb' : 'hu'; if (H && H.hyphenators && H.hyphenators[HK]) H.hyphenators[HK].then(() => { window.__fmtHyphReady = true; RAG.later(200); }).catch(() => {}); });

/* fmtjust 2026-12-04: (1) a legalabb haromsoros szovegblokk mindig sorkizart, (2) a relaciojel az ertekehez tapad, (3) a szavak kozotti nyillanc a nyil elott torhet */
(function () {
  if (typeof window === 'undefined' || window.__fmtJust) return; window.__fmtJust = 1;
  var NB = ' ', SHY = '­', doc = document;
  var st = doc.createElement('style');
  st.textContent = 'html body .fj.fj.fj.fj.fj{text-align:justify!important;hyphens:manual;-webkit-hyphens:manual}html body .fj.fj.fj.fj.fj-c{text-align-last:center!important}html body .fj.fj.fj.fj.fj-l{text-align-last:auto!important}html body .fj.fj.fj.fj>.fj-kc{text-align:center!important;text-align-last:center!important}html body .fj.fj.fj.fj>.fj-kl{text-align:left!important;text-align-last:auto!important}';
  (doc.head || doc.documentElement).appendChild(st);
  var SKIP = 'svg,math,.f,script,style,button,select,option,textarea,input,code,pre,table,nav,h1,h2,h3,h4,h5,h6,summary,label,.nojust,[contenteditable]';
  var RE_REL = /(^|[\s( „])([≤≥≈<>~±]) (?=[\p{N}\p{L}(])/gu;
  var RE_ARR = /([\p{L}­]{3}[)”]?)[  ]→[  ](?=[(„]?[\p{L}­]{3})/gu;
  var RE_WORD = /^[(„]?[\p{L}]{6,}[.,;:!?)”]*$/u;
  var hy = null, memo = new WeakMap(), busy = false, dirty = false, timer = 0, lastW = 0;
  function root() { return doc.body; }
  function fixText(n) {
    var s = n.nodeValue, o = s;
    if (/[≤≥≈<>~±] /.test(s)) s = s.replace(RE_REL, '$1$2' + NB);
    if (s.indexOf('→') >= 0) s = s.replace(RE_ARR, '$1 →' + NB);
    if (s !== o) n.nodeValue = s;
  }
  function lines(el, cap) {
    var r = doc.createRange(); r.selectNodeContents(el); var rs = r.getClientRects(), tops = [];
    for (var i = 0; i < rs.length; i++) { var q = rs[i]; if (!q.width || !q.height) continue; var f = false; for (var j = 0; j < tops.length; j++) if (Math.abs(tops[j] - q.top) < q.height * 0.6) { f = true; break; } if (!f) { tops.push(q.top); if (tops.length >= (cap || 3)) return tops.length; } }
    return tops.length;
  }
  function glue(el) {
    var w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var s = n.nodeValue, o = s; if (s.indexOf(' ') < 0) continue;
      s = s.replace(/ ([=\u2264\u2265\u2248\u00D7\u00B1<>]) (?=\S)/g, NB + '$1' + NB).replace(/(\d) (?=[a-zA-Z\u00B5\u00B0%\u2030][\p{L}\u00B2\u00B3\/%]{0,4}(?![\p{L}]))/gu, '$1' + NB);
      if (s !== o) n.nodeValue = s; }
  }
  function hyphenate(el) {
    if (!hy || el.textContent.indexOf(SHY) >= 0) return;
    var w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (n) {
      var p = n.parentElement; if (!p || p.closest('sub,sup,code,.nb,.nw,.f,.formula') || getComputedStyle(p).whiteSpace.indexOf('nowrap') >= 0) return;
      var parts = n.nodeValue.split(' '), ch = false;
      for (var i = 0; i < parts.length; i++) if (RE_WORD.test(parts[i])) { var h = hy(parts[i]); if (h && h !== parts[i]) { parts[i] = h; ch = true; } }
      if (ch) n.nodeValue = parts.join(' ');
    });
  }
  function check(el) {
    if (el.closest(SKIP) || !el.offsetParent) return;
    if (el.closest('.formula,.eq') && /[=\u2264\u2265\u2248]/.test(el.textContent)) return;   /* keplet: marad kozepen */
    var w = el.clientWidth, len = el.textContent.length, m = memo.get(el);
    if (m && m[0] === w && m[1] === len) return; memo.set(el, [w, len]);
    var cs = getComputedStyle(el), fs = parseFloat(cs.fontSize) || 16, lh = parseFloat(cs.lineHeight) || fs * 1.4;
    if (el.offsetHeight < lh * 2.5) { if (el.classList.contains('fj') && lines(el) < 2) el.classList.remove('fj', 'fj-c', 'fj-l'); return; }
    if (el.classList.contains('fj')) return;
    var ta = cs.textAlign; if (ta === 'justify' && !el.classList.contains('rag')) return;
    if (parseInt(cs.fontWeight, 10) >= 600 || fs >= 22 || cs.whiteSpace.indexOf('pre') === 0 || cs.whiteSpace === 'nowrap') return;
    var kids = [], kl = 0;
    for (var c = el.firstElementChild; c; c = c.nextElementSibling) { if (c.tagName === 'BR') continue; var kc = getComputedStyle(c), d = kc.display; if (d.indexOf('inline') === 0 || d === 'contents' || d === 'none') continue; if (kc.position === 'absolute' || kc.position === 'fixed') continue; if (d !== 'block' && d !== 'list-item') return; var k = lines(c, 3); if (k >= 3) return; kl += k; kids.push([c, kc.textAlign]); }
    if (kids.length > 3) return;
    if (lines(el, 3 + kl) < 3 + kl) return;
    kids.forEach(function (q) { q[0].classList.add(q[1].indexOf('center') >= 0 ? 'fj-kc' : q[1] === 'justify' ? 'fj-kj' : 'fj-kl'); });
    el.classList.add('fj', ta.indexOf('center') >= 0 ? 'fj-c' : 'fj-l'); glue(el); hyphenate(el);
  }
  function scan() {
    if (busy) { dirty = true; return; } busy = true; dirty = false; window.__fmtJustBusy = 1;
    var W = doc.documentElement.clientWidth;
    if (lastW && W !== lastW) { memo = new WeakMap(); doc.querySelectorAll('.fj').forEach(function (e) { e.classList.remove('fj', 'fj-c', 'fj-l'); }); }
    lastW = W;
    var w = doc.createTreeWalker(root(), NodeFilter.SHOW_TEXT), seen = new Set(), disp = new Map();
    function isInline(e) { var d = disp.get(e); if (d === undefined) { d = getComputedStyle(e).display.indexOf('inline') === 0; disp.set(e, d); } return d; }
    function step() {
      var t0 = performance.now(), n;
      while ((n = w.nextNode())) {
        if (n.nodeValue.length > 2 && n.nodeValue.trim()) {
          var el = n.parentElement;
          if (el && !el.closest('svg,script,style,textarea,code,pre')) {
            fixText(n);
            while (el && el !== doc.body && isInline(el)) el = el.parentElement;
            if (el && !seen.has(el)) { seen.add(el); check(el); }
          }
        }
        if (performance.now() - t0 > 10) { setTimeout(step, 0); return; }
      }
      busy = false; window.__fmtJustBusy = 0; if (dirty) later(200);
    }
    step();
  }
  function later(ms) { clearTimeout(timer); timer = setTimeout(scan, ms || 250); }
  function start() {
    scan();
    var H = window.Hyphenopoly;
    if (H && H.hyphenators) { var en = (doc.documentElement.lang || 'hu').toLowerCase().indexOf('en') === 0; var pr = H.hyphenators[en ? 'en-gb' : 'hu'] || H.hyphenators[en ? 'en-us' : 'hu']; if (pr && pr.then) pr.then(function (f) { hy = function (s) { return f(s); }; doc.querySelectorAll('.fj').forEach(hyphenate); }).catch(function () {}); }
    try { new MutationObserver(function (recs) {
      var ch = false;
      for (var a = 0; a < recs.length; a++) { var r0 = recs[a]; if (r0.type !== 'attributes') { ch = true; continue; } var t0 = r0.target; if (t0.classList && t0.classList.contains('rag') && !t0.classList.contains('fj')) { memo.delete(t0); check(t0); } }
      if (!ch) return;
      if (busy || recs.length > 40) { later(300); return; }
      var seen = new Set(), k = 0;
      for (var i = 0; i < recs.length; i++) {
        if (recs[i].type === 'attributes') continue; var t = recs[i].target, e = t.nodeType === 1 ? t : t.parentElement; if (!e || !e.isConnected || e.closest('svg,script,style,textarea,code,pre')) continue;
        var w = doc.createTreeWalker(t, NodeFilter.SHOW_TEXT), n = t.nodeType === 3 ? t : w.nextNode();
        while (n) { if (++k > 300) { later(300); return; } if (n.nodeValue.length > 2 && n.nodeValue.trim()) { fixText(n); var el = n.parentElement; while (el && el !== doc.body && getComputedStyle(el).display.indexOf('inline') === 0) el = el.parentElement; if (el && !seen.has(el)) { seen.add(el); check(el); } } n = t.nodeType === 3 ? null : w.nextNode(); }
      }
    }).observe(root(), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    addEventListener('resize', function () { later(250); });
    addEventListener('load', function () { later(300); });
    doc.addEventListener('click', function () { later(450); }, true);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { memo = new WeakMap(); later(100); });
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})();
/* /fmtjust */

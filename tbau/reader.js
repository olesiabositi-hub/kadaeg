/* Кадæг reader: renders BOOK, weather, frames, bookmark, settings, map, sound. */
(() => {
const B = window.BOOK, GL = window.GLOSS, GF = window.GLOSS_FORMS, PL = window.PLACES;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {get(k,d){try{const v=localStorage.getItem('kadaeg.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
               set(k,v){try{localStorage.setItem('kadaeg.'+k,JSON.stringify(v))}catch(e){}}};
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ---------- preferences ---------- */
const FS = [16, 18, 19, 21, 24, 27, 31];
const P = Object.assign({theme: root.dataset.theme || 'night', fs: 2, contrast: 'normal', weather: 'full'}, store.get('prefs', {}));
const applyPrefs = () => {
  root.dataset.theme = P.theme; root.dataset.contrast = P.contrast;
  root.style.setProperty('--fs', FS[P.fs] + 'px');
  root.style.setProperty('--lh', P.fs >= 4 ? 1.62 : 1.72);
  root.style.setProperty('--col', P.fs >= 5 ? '46rem' : '40rem');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', P.theme === 'paper' ? '#efe6d2' : '#0e1215');
  store.set('prefs', P);
};
applyPrefs();

/* ---------- glossary marking ---------- */
const form2key = {};
for (const k in GF) for (const f of GF[k]) {
  form2key[f] = k;
  if (f[0] === f[0].toLowerCase()) form2key[f[0].toUpperCase() + f.slice(1)] = k;
}
const forms = Object.keys(form2key).sort((a, b) => b.length - a.length);
const L = 'А-Яа-яЁё';
const reG = new RegExp('(^|[^' + L + '-])(' + forms.map(f => f.replace(/[-]/g, '\\-')).join('|') + ')(?![' + L + '-])', 'g');
const gloss = (s, seen) => esc(s).replace(reG, (m, a, w) => {
  const k = form2key[w]; if (seen.has(k)) return m; seen.add(k);
  return a + '<span class="g' + (GL[k][3] ? ' pl' : '') + '" tabindex="0" role="button" data-g="' + k + '">' + w + '</span>';
});

/* ---------- render ---------- */
// focal point (x%, y%) of each vertical frame: what must stay in view when a portrait screen crops the sides
const FOCAL = {'I-1':[42,45],'I-2':[52,45],'T1':[55,55],'I-4':[45,30],'I-5':[58,40],'I-6':[50,45],'I-7':[40,45],'II-1':[48,35],'II-2':[50,35],
  'III-1':[52,55],'IV-1':[50,40],'V-1':[50,40],'V-2':[48,45],'V-3':[55,50],'VI-1':[50,50],'VII-1':[45,55],'VII-2':[50,45],'VIII-1':[50,45],
  'IX-1':[45,55],'IX-2':[45,45],'IX-3':[55,50],'X-1':[45,45],'XII-1':[45,35],'XII-2':[45,45],'XII-3':[50,40],'XII-4':[55,45],'XII-5':[60,40],
  'XII-6':[50,45],'XII-7':[50,40],'XII-8':[50,55],'XII-9':[50,35],'XII-10':[50,45],'XIII-1':[45,40],'XIII-2':[50,40],'XIII-3':[45,55]};
const ORN = '<svg class="orn" viewBox="0 0 120 14" aria-hidden="true"><path d="M0 7h46M74 7h46" stroke="currentColor" stroke-width="1"/><path d="M60 1l6 6-6 6-6-6z" fill="none" stroke="currentColor"/><circle cx="60" cy="7" r="1.6" fill="currentColor"/></svg>';
let K = 0, html = '', vi = 0;
const media = (b, i) => {
  const c = b.f, cap = '<figcaption class="cap"><small>Кадр</small>' + esc(b.cap) + '</figcaption>';
  const lq = '<img class="m lq" src="media/' + c + '-lq.webp" alt="" aria-hidden="true">', fp = FOCAL[c] || [50, 45];
  const hd = b.vid
    ? '<video class="m hd" muted playsinline loop preload="none" poster="media/' + c + '.webp" data-src="media/' + b.vid + '.mp4" aria-label="' + esc(b.cap) + '"></video>'
    : '<img class="m hd" data-src="media/' + c + '.webp" alt="' + esc(b.cap) + '" decoding="async">';
  return '<figure class="shot" data-mood="' + b.mood + '" data-code="' + c + '" style="--fx:' + fp[0] + '%;--fy:' + fp[1] + '%"><img class="bgb" src="media/' + c + '-lq.webp" alt="" aria-hidden="true"><div class="pic">' + lq + hd + '<div class="fl"></div></div>' + cap + '</figure>';
};
for (const ch of B.chapters) {
  const seen = new Set();
  html += '<div class="sheet-p"><header class="chap mk" id="ch-' + ch.id + '" data-mood="' + ch.mood + '" data-c="' + ch.id + '"><div class="n">Глава ' + esc(ch.num) + '</div><h2>' + esc(ch.title) + '</h2><div class="meta">≈ ' + ch.min + ' мин чтения</div>' + ORN + '</header><article class="read">';
  let first = true;
  for (const b of ch.blocks) {
    if (b.p != null) {
      const d = /^[—«(]/.test(b.p);
      const cls = [first && !d ? 'first' : '', d ? 'd' : '', b.epi ? 'epi' : ''].filter(Boolean).join(' ');
      html += '<p data-k="' + (K++) + '" data-c="' + ch.id + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + gloss(b.p, seen) + '</p>';
      first = false;
    } else if (b.v) {
      html += '<div class="verse" data-k="' + (K++) + '" data-c="' + ch.id + '"><b>' + esc(b.t) + '</b>' + esc(b.v) + '</div>';
    } else if (b.sep) {
      html += '<div class="sep" aria-hidden="true">✦ ✦ ✦</div>';
    } else if (b.f) {
      html += '</article></div>' + media(b) + '<div class="sheet-p"><article class="read">';
    } else if (b.mood) {
      html += '<i class="mk" data-mood="' + b.mood + '" aria-hidden="true"></i>';
    }
  }
  html += '</article></div>';
}
$('#book').innerHTML = html;
const paras = $$('#book [data-k]'), marks = $$('#book .mk, #book .shot'), shots = $$('.shot');
const chapEls = $$('.chap');
const chById = Object.fromEntries(B.chapters.map(c => [c.id, c]));

/* ---------- lazy media ---------- */
const near = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const m = e.target.querySelector('.hd');
  if (m && m.dataset.src) {
    if (m.tagName === 'VIDEO') { m.src = m.dataset.src; m.addEventListener('loadeddata', () => m.classList.add('on'), {once: true}); m.load(); }
    else { m.onload = () => m.classList.add('on'); m.src = m.dataset.src; }
    delete m.dataset.src;
  }
  near.unobserve(e.target);
}), {rootMargin: '120% 0px'});
const vis = new IntersectionObserver(es => es.forEach(e => {
  const s = e.target, v = s.querySelector('video');
  s.classList.toggle('in', e.intersectionRatio > .35);
  s._vis = e.isIntersecting;
  if (v) { if (e.intersectionRatio > .15 && !still) v.play().catch(() => {}); else v.pause(); }
}), {threshold: [0, .15, .35, .6]});
shots.forEach(s => { near.observe(s); vis.observe(s); });

/* ---------- dialogs ---------- */
const sheet = $('#sheet'), card = $('#card');
let lastFocus = null;
const open = (h) => { lastFocus = document.activeElement; card.innerHTML = '<button class="x" type="button" aria-label="Закрыть">×</button>' + h; sheet.classList.add('on'); card.querySelector('.x').focus(); };
const close = () => { sheet.classList.remove('on'); lastFocus && lastFocus.focus && lastFocus.focus(); };
sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('.x')) close(); const a = e.target.closest('a[href^="#ch-"]'); if (a) close(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (mapw.classList.contains('on')) closeMap(); else close(); } });

const showG = k => {
  const g = GL[k];
  open('<h3>' + esc(g[0]) + '</h3><div class="k">' + esc(g[1]) + '</div><p>' + esc(g[2]) + '</p>' + (g[3] ? '<button class="lnk" type="button" data-map="' + g[3] + '">◎ Показать на карте</button>' : ''));
};
$('#book').addEventListener('click', e => { const g = e.target.closest('.g'); if (g) showG(g.dataset.g); });
$('#book').addEventListener('keydown', e => { const g = e.target.closest('.g'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showG(g.dataset.g); } });
card.addEventListener('click', e => { const m = e.target.closest('[data-map]'); if (m) { close(); openMap(m.dataset.map); } });

/* ---------- position, progress, bookmark ---------- */
const findTop = () => { // first paragraph whose bottom is below 22% of the viewport
  let lo = 0, hi = paras.length - 1, y = innerHeight * .22;
  while (lo < hi) { const m = (lo + hi) >> 1; if (paras[m].getBoundingClientRect().bottom < y) lo = m + 1; else hi = m; }
  return paras[lo];
};
let cur = null, saveT = 0;
const saved = store.get('pos', null), maxK = store.get('max', 0);
const scrollToK = (k, smooth) => { const el = paras[Math.min(k, paras.length - 1)]; if (!el) return; const y = el.getBoundingClientRect().top + scrollY - innerHeight * .2; scrollTo({top: y, behavior: smooth ? 'smooth' : 'auto'}); };

/* ---------- toc & settings ---------- */
const toc = () => {
  const now = cur ? cur.dataset.c : null, mk = store.get('max', 0);
  const firstK = id => +($('#ch-' + id).parentElement.querySelector('[data-k]')?.dataset.k || 0);
  open('<h3>Оглавление</h3><div class="k">' + B.chapters.length + ' частей · около ' + String(Math.round(B.chapters.reduce((a, c) => a + c.min, 0) / 60 * 10) / 10).replace('.', ',') + ' ч чтения</div><ul class="toc">' +
    B.chapters.map(c => '<li class="' + (c.id === now ? 'now' : '') + (firstK(c.id) < mk && c.id !== now ? ' done' : '') + '"><a href="#ch-' + c.id + '"><span class="nn">' + esc(c.num) + '</span><span class="tt">' + esc(c.title) + '</span><span class="mm">' + c.min + ' мин</span></a></li>').join('') + '</ul>');
};
const seg = (name, opts, val) => '<div class="seg" data-set="' + name + '">' + opts.map(([v, t]) => '<button type="button" data-v="' + v + '" aria-pressed="' + (String(v) === String(val)) + '">' + t + '</button>').join('') + '</div>';
const settings = () => {
  open('<h3>Чтение</h3><div class="k">Настройки сохранятся на этом устройстве</div>' +
    '<div class="set"><h4>Размер текста</h4><div class="fsrow"><button type="button" data-fs="-1" aria-label="Мельче">А−</button><div class="pv">Залихан</div><button type="button" data-fs="1" aria-label="Крупнее" style="font-size:20px">А+</button></div></div>' +
    '<div class="set"><h4>Страница</h4>' + seg('theme', [['night', 'Ночь'], ['paper', 'Бумага']], P.theme) + '</div>' +
    '<div class="set"><h4>Контраст</h4>' + seg('contrast', [['normal', 'Обычный'], ['high', 'Высокий']], P.contrast) + '</div>' +
    '<div class="set"><h4>Погода</h4>' + seg('weather', [['full', 'Полная'], ['quiet', 'Только в кадрах'], ['off', 'Выключить']], P.weather) + '</div>');
};
card.addEventListener('click', e => {
  const f = e.target.closest('[data-fs]');
  if (f) { const k = cur && +cur.dataset.k; P.fs = Math.max(0, Math.min(FS.length - 1, P.fs + +f.dataset.fs)); applyPrefs(); if (k > 0) scrollToK(k); return; }
  const b = e.target.closest('.seg button');
  if (b) { const s = b.parentElement.dataset.set; P[s] = b.dataset.v; applyPrefs(); b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
});

/* ---------- weather ---------- */
const cv = $('#fx'), cx = cv.getContext('2d'), glow = $('.glow');
let W = 0, H = 0, dpr = 1, mode = '', parts = [];
const rs = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; };
addEventListener('resize', rs); rs();
const COUNT = {storm: 120, hearth: 46, dawn: 50, grove: 50, night: 40, day: 36, snow: 110};
const mk = () => { const r = Math.random;
  switch (mode) {
    case 'storm': return {x: r() * W * 1.3, y: r() * H, v: (13 + r() * 9) * dpr, l: (12 + r() * 16) * dpr};
    case 'hearth': return {x: W * (.1 + r() * .8), y: H + r() * H * .4, v: (.5 + r() * 1.1) * dpr, s: (.8 + r() * 1.8) * dpr, a: r()};
    case 'snow': return {x: r() * W, y: r() * H, v: (.5 + r() * 1.2) * dpr, s: (1 + r() * 2.4) * dpr, a: r() * 6};
    default: return {x: r() * W, y: r() * H, v: (.12 + r() * .35) * dpr, s: (.8 + r() * 1.7) * dpr, a: r() * 6};
  } };
const setMode = m => { if (m === mode) return; mode = m; parts = Array.from({length: COUNT[m] || 40}, mk); snd.mode(m); };
let rects = [];
const inF = (x, y) => { for (const r of rects) if (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]) return true; return false; };
let nextFlash = performance.now() + 4000;
const paper = () => P.theme === 'paper';
const tick = t => {
  cx.clearRect(0, 0, W, H);
  if (P.weather !== 'off') {
    const faint = P.weather === 'full' ? 1 : 0;
    rects = shots.filter(s => s._vis).map(s => { const b = s.getBoundingClientRect(); return [b.left * dpr, b.top * dpr, b.right * dpr, b.bottom * dpr]; });
    if (mode === 'storm') {
      cx.lineWidth = 1 * dpr;
      const strong = [], weak = [];
      for (const p of parts) { (inF(p.x, p.y) ? strong : weak).push(p); p.y += p.v; p.x -= p.v * .3; if (p.y > H) { p.y = -20; p.x = Math.random() * W * 1.3; } }
      cx.strokeStyle = 'rgba(200,215,228,.36)'; cx.beginPath(); for (const p of strong) { cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.l * .3, p.y + p.l); } cx.stroke();
      if (faint) { cx.strokeStyle = paper() ? 'rgba(70,90,105,.10)' : 'rgba(190,210,225,.09)'; cx.beginPath(); for (const p of weak) { cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.l * .3, p.y + p.l); } cx.stroke(); }
      if (t > nextFlash) {
        nextFlash = t + 7000 + Math.random() * 10000;
        const vs = shots.find(s => s._vis && s.dataset.mood === 'storm');
        if (vs) vs.querySelector('.fl').animate([{opacity: 0}, {opacity: .45}, {opacity: .05}, {opacity: .3}, {opacity: 0}], {duration: 800});
        if (faint || vs) glow.animate([{opacity: 0}, {opacity: vs ? .5 : .28}, {opacity: 0}], {duration: 1400, easing: 'ease-out'});
        snd.thunder();
      }
    } else {
      const col = {hearth: '255,150,60', dawn: '255,224,186', grove: '226,238,190', night: '190,205,225', day: '255,246,214', snow: paper() ? '120,140,155' : '240,244,248'}[mode] || '230,230,230';
      for (const p of parts) {
        const sf = inF(p.x, p.y); if (!sf && !faint) { step(p, t); continue; }
        const base = mode === 'hearth' ? .75 * (1 - p.a) : mode === 'snow' ? .8 : .45;
        cx.fillStyle = 'rgba(' + col + ',' + (sf ? base : base * (mode === 'snow' ? .45 : .35)) + ')';
        cx.beginPath(); cx.arc(p.x, p.y, p.s, 0, 7); cx.fill(); step(p, t);
      }
    }
  }
  requestAnimationFrame(tick);
};
const step = (p, t) => {
  if (mode === 'hearth') { p.y -= p.v; p.x += Math.sin(t / 400 + p.s) * .5 * dpr; p.a += .004; if (p.a > 1 || p.y < 0) { Object.assign(p, mk()); p.a = 0; } }
  else if (mode === 'snow') { p.y += p.v; p.x += Math.sin(t / 1300 + p.a) * .6 * dpr; if (p.y > H) { p.y = -10; p.x = Math.random() * W; } }
  else { p.y -= p.v * .4; p.x += Math.sin(t / 1500 + p.a) * .3 * dpr; if (p.y < 0) p.y = H; }
};

/* ---------- sound: synthesized wind, rain, fire; optional soundtrack ---------- */
const snd = (() => {
  let ac, wg, on = false, cur = 'storm', music = null;
  const noise = () => { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } const s = ac.createBufferSource(); s.buffer = b; s.loop = true; return s; };
  const start = () => {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const n = noise(), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = .7;
    wg = ac.createGain(); wg.gain.value = 0; n.connect(f).connect(wg).connect(ac.destination); n.start();
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .13; lg.gain.value = 260; lfo.connect(lg).connect(f.frequency); lfo.start();
    setInterval(() => { if (!on || cur !== 'hearth') return; const o = ac.createBufferSource(), b = ac.createBuffer(1, 800, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < 800; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / 800); o.buffer = b; const g = ac.createGain(); g.gain.value = .1 + Math.random() * .18; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500; o.connect(hp).connect(g).connect(ac.destination); o.start(); }, 150);
    if (window.SOUNDTRACK) { music = new Audio(window.SOUNDTRACK); music.loop = true; music.volume = 0; }
  };
  const level = () => (({storm: .75, hearth: .22, dawn: .1, grove: .16, night: .2, day: .08, snow: .24})[cur] || .1) * (music ? .5 : 1);
  const fade = (a, to) => { const s = a.volume, t0 = performance.now(); const f = () => { const k = Math.min(1, (performance.now() - t0) / 1500); a.volume = s + (to - s) * k; if (k < 1) requestAnimationFrame(f); else if (!to) a.pause(); }; if (to) a.play().catch(() => {}); f(); };
  return {
    toggle() { if (!ac) start(); on = !on; if (on) ac.resume(); wg.gain.setTargetAtTime(on ? level() : 0, ac.currentTime, .6); if (music) fade(music, on ? .55 : 0); return on; },
    mode(m) { cur = m; if (ac && on) wg.gain.setTargetAtTime(level(), ac.currentTime, 1.4); },
    thunder() { if (!ac || !on || cur !== 'storm') return; const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 170; g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(1.4, ac.currentTime + .5); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + 4.5); s.connect(f).connect(g).connect(ac.destination); s.start(ac.currentTime + .3); s.stop(ac.currentTime + 5.2); }
  };
})();

/* ---------- scroll loop ---------- */
const bar = $('#bar'), prog = $('#prog'), bT = $('#bT'), wax = $('#wax'), book = $('#book');
let ticking = false;
const onScroll = () => {
  ticking = false;
  const vh = innerHeight, y = scrollY;
  bar.classList.toggle('on', y > vh * .7);
  const br = book.getBoundingClientRect(), pr = Math.max(0, Math.min(1, (vh * .5 - br.top) / br.height));
  prog.style.width = pr * 100 + '%';
  wax.setAttribute('y', 10 + 18 * pr); wax.setAttribute('height', 18 * (1 - pr) + 1);
  // mood: last marker above the middle of the screen
  let m = 'storm';
  for (const el of marks) { if (el.getBoundingClientRect().top < vh * .55) m = el.dataset.mood; else break; }
  setMode(m);
  // parallax & slow zoom on visible frames
  if (!still) for (const s of shots) if (s._vis) { const b = s.getBoundingClientRect(), k = Math.max(-1, Math.min(1, (b.top + b.height / 2 - vh / 2) / vh));
    s.querySelector('.bgb').style.transform = 'translate3d(0,' + (k * 40).toFixed(1) + 'px,0)';
    const z = (1.035 - .035 * Math.abs(k)).toFixed(4); s.querySelectorAll('.m').forEach(e => e.style.transform = 'scale(' + z + ')'); }
  // chapter label & bookmark
  if (br.top < vh * .3 && br.bottom > 0) {
    cur = findTop();
    const c = chById[cur.dataset.c];
    const label = 'Глава ' + c.num + ' · ' + c.title;
    if (bT._l !== label) { bT._l = label; bT.innerHTML = '<b>' + esc(label) + '</b>' + Math.round(pr * 100) + '% книги'; }
    else bT.lastChild.textContent = Math.round(pr * 100) + '% книги';
    clearTimeout(saveT);
    saveT = setTimeout(() => { const k = +cur.dataset.k; store.set('pos', {k, c: cur.dataset.c, t: Date.now()}); if (k > store.get('max', 0)) store.set('max', k); }, 500);
  }
};
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, {passive: true});
addEventListener('resize', onScroll);

/* ---------- hero, buttons ---------- */
const startBtn = $('#start');
if (saved && saved.k > 3 && chById[saved.c]) {
  const c = chById[saved.c];
  startBtn.innerHTML = 'Продолжить <small>гл. ' + esc(c.num) + '</small>';
  startBtn.addEventListener('click', e => { e.preventDefault(); scrollToK(saved.k, true); });
  $('#fromStart').hidden = false;
  if (!location.hash) setTimeout(() => { const t = $('#toast'); t.querySelector('span').textContent = 'Вы остановились на главе ' + c.num + ' «' + c.title + '»'; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 9000); }, 1600);
}
$('#toast').addEventListener('click', e => { const t = $('#toast'); if (e.target.closest('.go-on')) scrollToK(saved.k, true); if (e.target.closest('button')) t.classList.remove('on'); });
const hv = $('.hero video');
if (still && hv) hv.removeAttribute('autoplay'); else if (hv) hv.play().catch(() => {});
for (const id of ['bToc', 'tocBtn', 'tocEnd']) $('#' + id)?.addEventListener('click', toc);
$('#bFs').addEventListener('click', settings);
const bS = $('#bSnd'); bS.addEventListener('click', () => { try { bS.setAttribute('aria-pressed', snd.toggle()); } catch (e) {} });
$('#shareBtn')?.addEventListener('click', async () => { const d = {title: document.title, text: 'Святой Илья горы Тбау — живая осетинская книга', url: location.href.split('#')[0]}; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); $('#shareBtn').textContent = 'Ссылка скопирована'; } } catch (e) {} });

/* ---------- map ---------- */
const mapw = $('#mapw'); let map = null, markers = {}, spin = true;
const loadMap = () => new Promise((ok, no) => {
  if (window.maplibregl) return ok();
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '../assets/vendor/maplibre-gl.css'; document.head.append(l);
  const s = document.createElement('script'); s.src = '../assets/vendor/maplibre-gl.js'; s.onload = ok; s.onerror = no; document.head.append(s);
});
const hereId = () => { const c = cur ? +cur.dataset.c : 1; return c === 12 ? 'uacilla' : c === 13 ? 'necropolis' : c === 14 ? 'dargavs' : 'lamardon'; };
const placeCard = id => {
  const p = PL.find(x => x.id === id), mc = $('#mcard');
  mc.innerHTML = '<button class="x" type="button" aria-label="Закрыть">×</button><h4>' + esc(p.name) + '</h4><div class="s">' + esc(p.sub) + (id === hereId() ? ' · вы читаете здесь' : '') + '</div><p>' + esc(p.text) + '</p>' + (p.ch.length ? '<div class="chs">' + p.ch.map(([c, t]) => '<a href="#ch-' + c + '">Гл. ' + esc(chById[c].num) + ' · ' + esc(t) + '</a>').join('') + '</div>' : '');
  mc.classList.add('on');
  $$('.mchips button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
};
const flyTo = id => { const p = PL.find(x => x.id === id); spin = false; map.flyTo({center: p.ll, zoom: id === 'gizel' ? 12.5 : 13.6, pitch: 58, bearing: -20, duration: 2600, essential: true}); placeCard(id); };
const openMap = async (focus) => {
  mapw.classList.add('on'); document.body.style.overflow = 'hidden'; $('#mclose').focus();
  if (!map) {
    $('#mchips').innerHTML = PL.map(p => '<button type="button" data-id="' + p.id + '">' + esc(p.name) + '</button>').join('');
    try { await loadMap(); } catch (e) { $('#map').innerHTML = '<div class="mnote">Карта не загрузилась. Проверьте интернет и попробуйте ещё раз.</div>'; return; }
    const gl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
    if (!gl) { $('#map').innerHTML = '<div class="mnote">Ваш браузер не умеет показывать 3D-карту.</div>'; return; }
    map = new maplibregl.Map({container: 'map', attributionControl: false, maxPitch: 72, center: [44.52, 42.98], zoom: 9.6, pitch: 40, bearing: 0,
      style: {version: 8, sources: {
        sat: {type: 'raster', tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 18, attribution: 'Снимки © Esri, Maxar, Earthstar Geographics'},
        dem: {type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13, attribution: 'Рельеф: Mapzen, AWS Terrain Tiles'},
        hs: {type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13}},
        layers: [{id: 'bg', type: 'background', paint: {'background-color': '#1a2024'}},
          {id: 'sat', type: 'raster', source: 'sat', paint: {'raster-saturation': -.18, 'raster-contrast': .08, 'raster-brightness-max': P.theme === 'paper' ? 1 : .86}},
          {id: 'hill', type: 'hillshade', source: 'hs', paint: {'hillshade-exaggeration': .25, 'hillshade-shadow-color': '#0b0e10', 'hillshade-highlight-color': '#fff6e0'}}],
        terrain: {source: 'dem', exaggeration: 1.3}}});
    map.addControl(new maplibregl.AttributionControl({compact: true, customAttribution: 'Координаты © OpenStreetMap, lostosetia.ru'}));
    map.addControl(new maplibregl.NavigationControl({visualizePitch: true}), 'top-right');
    map.on('load', () => {
      try { map.setSky({'sky-color': '#5f7a8f', 'horizon-color': '#cfc6b3', 'fog-color': '#a9a9a0', 'sky-horizon-blend': .6, 'horizon-fog-blend': .55, 'fog-ground-blend': .35}); } catch (e) {}
      for (const p of PL) {
        const el = document.createElement('div'); el.className = 'pin ' + p.kind + (p.anchor ? ' ' + p.anchor : ''); el.innerHTML = '<span>' + esc(p.name) + '</span><i></i>'; el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', p.name);
        el.addEventListener('click', ev => { ev.stopPropagation(); flyTo(p.id); });
        markers[p.id] = new maplibregl.Marker({element: el, anchor: p.anchor || 'bottom'}).setLngLat(p.ll).addTo(map);
      }
      markHere();
      if (!focus) map.flyTo({center: [44.418, 42.846], zoom: 12.3, pitch: 58, bearing: -24, duration: still ? 0 : 5200, essential: true});
      else flyTo(focus);
      const t0 = performance.now(); const rot = () => { if (spin && mapw.classList.contains('on') && !map.isMoving()) map.setBearing(-24 + 14 * Math.sin((performance.now() - t0) / 9000)); if (spin) requestAnimationFrame(rot); };
      if (!still) setTimeout(rot, 5400);
    });
    ['mousedown', 'touchstart', 'wheel'].forEach(ev => map.getCanvas().addEventListener(ev, () => spin = false, {passive: true}));
  } else { map.resize(); markHere(); if (focus) flyTo(focus); }
};
const markHere = () => { const h = hereId(); for (const id in markers) markers[id].getElement().classList.toggle('here', id === h); };
const closeMap = () => { mapw.classList.remove('on'); document.body.style.overflow = ''; $('#mcard').classList.remove('on'); };
$('#mclose').addEventListener('click', closeMap);
$('#mchips').addEventListener('click', e => { const b = e.target.closest('button'); if (b && map) flyTo(b.dataset.id); });
$('#mcard').addEventListener('click', e => { if (e.target.closest('.x')) $('#mcard').classList.remove('on'); if (e.target.closest('a[href^="#ch-"]')) closeMap(); });
for (const id of ['bMap', 'mapBtn', 'mapEnd']) $('#' + id)?.addEventListener('click', () => openMap());

/* ---------- start ---------- */
if (!still) requestAnimationFrame(tick);
onScroll();
if (location.hash.startsWith('#ch-')) setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 50);
})();

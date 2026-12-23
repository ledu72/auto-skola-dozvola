(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.documentElement.classList.add('js');

/* meni */
const nav = $('#nav'), burger = $('.burger');
const menu = o => { $('.top').classList.toggle('menu-on', o); document.body.style.overflow = o ? 'hidden' : ''; nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) menu(false); });
matchMedia('(min-width:1240px)').addEventListener('change', () => menu(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

/* uvod: skrol vozi video */
const hero = $('.hero'), stage = $('.stage'), video = $('#v'), ring = $('.ring'), page = $('.page'), callbar = $('.callbar');
const bands = $$('.band').map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, op: -1, k: -1 }));
const STILL = matchMedia('(orientation:landscape) and (max-height:480px),(prefers-reduced-motion:reduce)');
const TALL = matchMedia('(orientation:portrait)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (p, a, b) => { const t = clamp((p - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let target = 0, shown = 0, raf = 0, last = 0, on = false, seen = true, src = '', ctrl = null, url = '';
let busy = false, pending = null, tries = 0;

const progress = () => clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight - innerHeight), 0, 1);
function seek(t) {
  if (!video.duration) return;
  t = Math.min(t, video.duration - .04);
  if (busy) { pending = t; return; }
  if (Math.abs(video.currentTime - t) < .01) return;
  busy = true; video.currentTime = t;
}
video.addEventListener('seeked', () => { busy = false; if (pending !== null) { const t = pending; pending = null; seek(t); } });
video.addEventListener('error', () => { busy = false; pending = null; stage.classList.remove('ready', 'loading'); });

function captions(p) {
  bands.forEach((b, i) => {
    const f = Math.min(.03, (b.b - b.a) / 3);
    const op = (i ? smooth(p, b.a, b.a + f) : 1) * (i < bands.length - 1 ? 1 - smooth(p, b.b - f, b.b) : 1);
    const k = i ? clamp((p - b.a) / .05, 0, 1) : 1;
    if (Math.abs(op - b.op) > .008 || (op !== b.op && (op === 0 || op === 1))) { b.op = op; b.el.style.opacity = op; b.el.style.visibility = op ? 'visible' : 'hidden'; }
    if (Math.abs(k - b.k) > .008 || (k !== b.k && k === 1)) { b.k = k; b.el.style.setProperty('--k', k); }
  });
  stage.classList.toggle('moved', p > .02);
}
function tick(now) {
  const dt = Math.min(100, now - (last || now)); last = now;
  shown += (target - shown) * (1 - Math.pow(.84, dt / 16.667));
  if (Math.abs(target - shown) < .0005) { shown = target; raf = 0; last = 0; } else raf = requestAnimationFrame(tick);
  seek(shown * video.duration); captions(shown);
}
function onScroll() {
  if (on) { target = progress(); if (!raf && seen) raf = requestAnimationFrame(tick); }
}
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) onScroll(); }).observe(hero);

async function load() {
  const next = TALL.matches ? 'assets/hero-mobile.mp4' : 'assets/hero-desktop.mp4';
  if (next === src) return;
  src = next; if (ctrl) ctrl.abort();
  const c = ctrl = new AbortController();
  stage.classList.remove('ready'); stage.classList.add('loading'); ring.style.setProperty('--ld', 126);
  let dog = setTimeout(() => c.abort(), 20000);
  try {
    const res = await fetch(next, { signal: c.signal, priority: 'low' });
    if (!res.ok) throw new Error(res.status);
    const total = +res.headers.get('Content-Length') || 8e6, rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      clearTimeout(dog); dog = setTimeout(() => c.abort(), 20000);
      parts.push(value); got += value.length;
      ring.style.setProperty('--ld', Math.round(126 * (1 - Math.min(1, got / total))));
    }
    if (c !== ctrl) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
    busy = false; pending = null; video.preload = 'auto'; video.src = url; video.load();
    video.addEventListener('loadeddata', async () => {
      try { await video.play(); video.pause(); } catch (_) { /* iOS ponekad trazi dodir */ }
      shown = target = progress(); seek(shown * video.duration); captions(shown);
      stage.classList.add('ready'); stage.classList.remove('loading');
    }, { once: true });
  } catch (_) { if (c === ctrl) { stage.classList.remove('loading'); src = ''; if (on && tries++ < 3) setTimeout(() => { if (on && !src) load(); }, 1500 * tries); } }
  finally { clearTimeout(dog); }
}
addEventListener('touchstart', () => { if (on && video.src) video.play().then(() => { video.pause(); onScroll(); }).catch(() => {}); }, { once: true, passive: true });

function mode() {
  on = !STILL.matches;
  if (on) { bands.forEach(b => { b.op = b.k = -1; }); shown = target = progress(); captions(shown); load(); onScroll(); }
  else { cancelAnimationFrame(raf); raf = 0; last = 0; }
}
STILL.addEventListener('change', mode); TALL.addEventListener('change', mode);

/* zaglavlje, linija puta i dugme za poziv */
const top_ = $('.top'), road = $('.obuka ol'), parkBox = $('.park');
let lp = -1;
function side() {
  const y = page.getBoundingClientRect().top, r = road.getBoundingClientRect(), q = parkBox.getBoundingClientRect();
  const p = Math.round(clamp((innerHeight * .85 - r.top) / (innerHeight * .3 + r.height * .5), 0, 1) * 250) / 250;
  if (p !== lp) { lp = p; road.style.setProperty('--p', p); }
  top_.classList.toggle('solid', y < 74);
  const playing = q.top < innerHeight * .6 && q.bottom > innerHeight * .4;
  callbar.classList.toggle('on', y < innerHeight * .4 && !playing && $('#kontakt').getBoundingClientRect().top > innerHeight * .6);
}
addEventListener('scroll', () => { onScroll(); side(); }, { passive: true });
addEventListener('resize', () => { onScroll(); side(); });
mode(); side();

/* ulazi */
const io = new IntersectionObserver(es => { let n = 0; es.forEach(e => { if (!e.isIntersecting && e.boundingClientRect.top > 0) return; const t = e.target; t.style.setProperty('--dl', n++ * .08 + 's'); t.classList.add('in'); io.unobserve(t); }); }, { rootMargin: '0px 0px -8% 0px' });
$$('.rv').forEach(e => io.observe(e));
document.addEventListener('visibilitychange', () => document.body.classList.toggle('paused', document.hidden));

/* parkiraj: volan, napred, nazad */
const game = $('#game'), lot = $('#lot'), car = $('#car'), body = $('#car svg'), bay = $('#bay'), wheel = $('#wheel'), win = $('#win'), wmsg = $('#wmsg'), toast = $('#toast'), clock = $('#clock');
const fronts = $$('.fw', car), conesEl = $$('.cone', lot), MAXW = 200, MAXS = .66;
let G = {}, st = {}, held = { up: 0, down: 0, left: 0, right: 0 }, grab = null, gr = 0, gl = 0, gseen = false, tt = 0, shownS = -1;

function layout() {
  const W = lot.clientWidth, H = lot.clientHeight, s = clamp(W / 740, .6, 1), L = 100 * s, w = 54 * s;
  G = { W, H, s, L, w, bw: w * 1.75, bh: L * 1.36 };
  G.bx = W * .84; G.by = H - G.bh;
  bay.style.cssText = `left:${G.bx - G.bw / 2}px;top:${G.by}px;width:${G.bw}px;height:${G.bh}px`;
  car.style.width = w * 60 / 48 + 'px'; car.style.height = L * 110 / 104 + 'px';
  G.cones = [[W * .4, H * .56], [G.bx - G.bw / 2 - 18 * s, G.by - 8 * s], [G.bx + G.bw / 2 + 18 * s, G.by - 8 * s], [W * .62, H * .74], [W * .22, H * .8]].map(([x, y]) => ({ x, y, r: 11 * s, hit: false }));
  conesEl.forEach((c, i) => { const q = G.cones[i]; c.style.left = q.x + 'px'; c.style.top = q.y + 'px'; c.style.setProperty('--cs', s); });
  restart();
}
function restart() {
  st = { x: 40 * G.s, y: G.H * .22, a: 0, v: 0, w: 0, t: 0, rest: 0, on: false, done: false };
  G.cones.forEach(c => { c.hit = false; }); conesEl.forEach(c => c.classList.remove('hit'));
  Object.keys(held).forEach(k => { held[k] = 0; }); $$('.pedal', game).forEach(p => p.classList.remove('on'));
  lot.classList.remove('done'); win.hidden = true; toast.classList.remove('on'); shownS = -1; paint();
}
/* x,y je zadnja osovina; centar vozila je ispred nje */
const centre = (x, y, a) => [x + Math.cos(a) * G.L * .28, y + Math.sin(a) * G.L * .28];
function corners(x, y, a) {
  const [cx, cy] = centre(x, y, a), c = Math.cos(a), s = Math.sin(a), l = G.L / 2, w = G.w / 2;
  return [[l, w], [l, -w], [-l, w], [-l, -w]].map(([p, q]) => [cx + p * c - q * s, cy + p * s + q * c]);
}
function paint() {
  const [cx, cy] = centre(st.x, st.y, st.a);
  car.style.transform = `translate(${cx.toFixed(2)}px,${cy.toFixed(2)}px) translate(-50%,-50%)`;
  body.style.transform = `rotate(${(st.a * 180 / Math.PI + 90).toFixed(2)}deg)`;
  const d = st.w / MAXW * MAXS * 180 / Math.PI;
  fronts.forEach(f => { f.style.transform = `rotate(${d.toFixed(1)}deg)`; });
  wheel.firstElementChild.style.transform = `rotate(${st.w.toFixed(1)}deg)`;
  wheel.setAttribute('aria-valuenow', Math.round(st.w));
  car.classList.toggle('brake', (held.down && st.v >= 0) || (held.up && st.v < 0));
  const sec = Math.floor(st.t); if (sec !== shownS) { shownS = sec; clock.textContent = sec + ' s'; }
}
function say(t) { toast.textContent = t; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 1600); }
function step(dt) {
  const key = held.right - held.left, s = G.s;
  if (key) st.w = clamp(st.w + key * 420 * dt, -MAXW, MAXW);
  else if (!grab && !st.keep) { const b = 480 * dt; st.w = Math.abs(st.w) <= b ? 0 : st.w - Math.sign(st.w) * b; }
  const go = held.up - held.down;
  if (go) st.v += go * (go * st.v < 0 ? 420 : 170) * s * dt;
  else { const b = 190 * s * dt; st.v = Math.abs(st.v) <= b ? 0 : st.v - Math.sign(st.v) * b; }
  st.v = clamp(st.v, -85 * s, 150 * s);
  if (st.v) {
    if (!st.on) st.on = true;
    const a = st.a + st.v / (G.L * .56) * Math.tan(st.w / MAXW * MAXS) * dt, x = st.x + Math.cos(a) * st.v * dt, y = st.y + Math.sin(a) * st.v * dt;
    if (corners(x, y, a).some(([p, q]) => p < 2 || q < 2 || p > G.W - 2 || q > G.H - 2)) { if (Math.abs(st.v) > 45 * s) say('Ivica poligona. Kreni na drugu stranu.'); st.v = 0; }
    else { st.a = a; st.x = x; st.y = y; }
  }
  if (st.on) st.t += dt;
  const [cx, cy] = centre(st.x, st.y, st.a), c = Math.cos(st.a), n = Math.sin(st.a);
  G.cones.forEach((k, i) => {
    if (k.hit) return;
    const dx = k.x - cx, dy = k.y - cy, p = dx * c + dy * n, q = -dx * n + dy * c;
    if (Math.hypot(p - clamp(p, -G.L / 2, G.L / 2), q - clamp(q, -G.w / 2, G.w / 2)) > k.r) return;
    k.hit = true; const e = conesEl[i], f = Math.sign(st.v) || 1;
    e.style.setProperty('--fx', (c * f * 34 - n * Math.sign(q) * 26) * s + 'px'); e.style.setProperty('--fy', (n * f * 34 + c * Math.sign(q) * 26) * s + 'px');
    e.classList.add('hit'); say('Čunj je pao!');
  });
  const inBay = corners(st.x, st.y, st.a).every(([p, q]) => p > G.bx - G.bw / 2 - 2 && p < G.bx + G.bw / 2 + 2 && q > G.by - 2);
  st.rest = inBay && !go && !st.v ? st.rest + dt : 0;
  if (st.rest > .25) finish();
}
function finish() {
  st.done = true; lot.classList.add('done'); toast.classList.remove('on');
  const n = G.cones.filter(c => c.hit).length;
  wmsg.textContent = n ? `Vreme: ${Math.round(st.t)} s. Oboreni čunjevi: ${n}. Probaj bez toga.` : `Vreme: ${Math.round(st.t)} s, a svi čunjevi stoje. Na pravom poligonu te čeka pravi auto.`;
  win.hidden = false;
}
const active = () => !st.done && (st.on || grab || st.v || held.up || held.down || held.left || held.right || (st.w && !st.keep));
function frame(now) {
  let dt = Math.min(.05, (now - (gl || now)) / 1000); gl = now;
  for (; dt > 0 && !st.done; dt -= .0125) step(Math.min(dt, .0125));
  paint();
  if (active() && gseen && !document.hidden) gr = requestAnimationFrame(frame); else { gr = 0; gl = 0; }
}
const wake = user => { if (user) gseen = true; if (!gr && active() && gseen) gr = requestAnimationFrame(frame); };
const letGo = () => { Object.keys(held).forEach(k => { held[k] = 0; }); $$('.pedal', game).forEach(p => p.classList.remove('on')); };
new IntersectionObserver(([e]) => { gseen = e.isIntersecting; if (gseen) wake(); else letGo(); }).observe(game);
addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); else wake(); });

$$('.pedal', game).forEach(p => {
  const k = p.dataset.k, set = v => { held[k] = v; p.classList.toggle('on', !!v); if (v) wake(true); };
  p.addEventListener('pointerdown', e => { if (e.button) return; p.setPointerCapture(e.pointerId); set(1); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => p.addEventListener(t, () => set(0)));
  p.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(1); } });
  p.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') set(0); });
  p.addEventListener('blur', () => set(0));
});
const angle = e => { const r = wheel.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
wheel.addEventListener('pointerdown', e => { if (e.button || st.done || grab) return; wheel.setPointerCapture(e.pointerId); grab = { id: e.pointerId, a: angle(e) }; st.keep = false; wake(true); });
wheel.addEventListener('pointermove', e => {
  if (!grab || e.pointerId !== grab.id) return;
  const a = angle(e); let d = a - grab.a; d -= Math.round(d / 360) * 360; grab.a = a; st.w = clamp(st.w + d, -MAXW, MAXW);
});
/* misem se ne moze drzati i volan i pedala, pa volan tada ostaje okrenut */
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => wheel.addEventListener(t, e => { if (grab && e.pointerId === grab.id) { grab = null; st.keep = e.pointerType === 'mouse'; wake(); } }));
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
game.addEventListener('keydown', e => { const k = KEYS[e.key]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (k === 'left' || k === 'right') st.keep = false; held[k] = 1; wake(true); });
addEventListener('keyup', e => { const k = KEYS[e.key]; if (k) held[k] = 0; });
game.addEventListener('contextmenu', e => e.preventDefault());
lot.addEventListener('pointerdown', () => lot.focus({ preventScroll: true }));
$$('.again', game).forEach(b => b.addEventListener('click', () => { restart(); lot.focus({ preventScroll: true }); }));
let lw = 0; new ResizeObserver(() => { const k = lot.clientWidth + 'x' + lot.clientHeight; if (k !== lw) { lw = k; layout(); } }).observe(lot);

/* upit: otvara postu posetioca, nista se ne salje sa sajta */
const form = $('#f'), fm = $('#fm');
form.addEventListener('submit', e => {
  e.preventDefault();
  const bad = [form.ime, form.tel].filter(i => { const b = !i.value.trim() || (i === form.tel && i.value.replace(/\D/g, '').length < 8); i.setAttribute('aria-invalid', b); return b; });
  fm.classList.toggle('err', !!bad.length);
  if (bad.length) { fm.textContent = bad[0] === form.ime ? 'Upiši svoje ime.' : 'Upiši ceo broj telefona.'; bad[0].focus(); return; }
  const body = `Zdravo, zanima me cena obuke.\n\nKategorija: ${form.kat.value}\nIme: ${form.ime.value.trim()}\nTelefon: ${form.tel.value.trim()}\n\n${form.por.value.trim()}`;
  fm.textContent = 'Poruka je spremna u tvojoj pošti. Pritisni pošalji. Ako se pošta nije otvorila, pozovi 069 551 41 16.';
  location.href = `mailto:dozvola.doo@gmail.com?subject=${encodeURIComponent('Upit za kategoriju ' + form.kat.value)}&body=${encodeURIComponent(body)}`;
});
})();

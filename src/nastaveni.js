// NASTAVENÍ VIZUÁLŮ: rozsahy posuvníků, palety, výchozí hodnoty. Žádné kreslení.
const P = { shape: [0, 1, 0], hue: [0, 1, 0], freq: [.3, 3, 1], speed: [0, 2.5, .7], warp: [0, 1, .4], soft: [0, 1, .5], grain: [0, 1, .15], chroma: [0, 1, .1], rot: [-180, 180, 0], cx: [0, 1, .5], cy: [0, 1, .5],
  at: [0, 1e5, 4], dx: [-1e4, 1e4, 0], dy: [-1e4, 1e4, 0], sp: [-1e4, 1e4, 0] };       // at, dx, dy, sp = kde pohyb zrovna je, aby obrazovka navázala na telefon
const TEMPO = .6;      // celková rychlost všech vizuálů: menší = klidnější
const MOVES = ['plynuti', 'pulz', 'rotace', 'vlneni', 'stekani', 'dech', 'skoky'];
// pozadí, hlavní, druhá, akcent, světlo
const PALS = {
  puvodni: ['#0a0a10', '#2fae4e', '#e04fd0', '#3a5fc8', '#f4f4f0'],      // barvy díla; čísla jen pro ukázku a odlesk v koridoru
  mono: ['#050506', '#6f6f73', '#c4c4c7', '#ffffff', '#ffffff'],
  fialova: ['#07040c', '#4a1696', '#a878ff', '#22083f', '#f3eaff'],
  noc: ['#07080e', '#1746d1', '#ff5a2e', '#8fd3f0', '#fff1e2'], zele: ['#e9e6e1', '#d9203f', '#ff7d86', '#ffc9c0', '#ffffff'], petrol: ['#12606e', '#ff6b2c', '#ffb08a', '#0c2b3d', '#f8e9d8'], cervena: ['#ea1230', '#c391ff', '#0b0a0c', '#ff9fc6', '#ffffff'],
  zahrada: ['#12b2ec', '#08743a', '#ffe23d', '#052e1c', '#ffffff'], svetlo: ['#030308', '#ff2b18', '#1c4dff', '#3ff08a', '#ffffff'], limetka: ['#0b0c09', '#d3f41c', '#ff6fae', '#5b6a12', '#fbfff0'], ocel: ['#b9bdc1', '#17191d', '#f4f4f0', '#e9924e', '#ffffff'],
};
const PRESET = {
  fraktal:  { m: 'plynuti', p: 'puvodni', freq: 1.6, shape: .36, warp: .1, soft: .5, grain: .15, chroma: .04, speed: .7 },
  mrizky:   { m: 'plynuti', p: 'puvodni', warp: .4, soft: .6, shape: .2, grain: .15, chroma: .03, speed: .8 },
  mycelium: { m: 'plynuti', p: 'puvodni', shape: .5, warp: .55, soft: .6, grain: .08, chroma: .02, speed: .8 },
  zare:     { m: 'plynuti', p: 'puvodni', warp: .4, soft: .5, grain: .1, chroma: .03, speed: .9 },
  sprej:    { m: 'plynuti', p: 'puvodni', shape: .5, warp: .35, soft: .45, grain: .12, chroma: .02, speed: .8 },
};
const FORMS = Object.keys(PRESET), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const preset = f => { const v = { f, mirror: 0, z: [0, 0, 0, 0, 0, 0, 0, 0] }; for (const k in P) v[k] = P[k][2]; return Object.assign(v, PRESET[f]); };
function sanitize(v) { if (!v || !FORMS.includes(v.f)) return null; const o = preset(v.f); if (MOVES.includes(v.m)) o.m = v.m; if (Object.keys(PALS).includes(v.p)) o.p = v.p; o.mirror = v.mirror ? 1 : 0; if (Array.isArray(v.z)) o.z = o.z.map((_, i) => typeof v.z[i] === 'number' && isFinite(v.z[i]) ? Math.round(clamp(v.z[i], -1, 1) * 1e3) / 1e3 : 0);
  for (const k in P) if (typeof v[k] === 'number' && isFinite(v[k])) o[k] = Math.round(clamp(v[k], P[k][0], P[k][1]) * 1e3) / 1e3; return o; }
const dice = () => Array.from({ length: 8 }, () => Math.random() * 2 - 1), any = a => a[Math.floor(Math.random() * a.length)], r = (a, b) => a + Math.random() * (b - a);
// Překvap mě: nová forma i stavba. S názvem formy = jiná varianta téže formy.
function random(not, same) { const v = preset(same || any(FORMS.filter(f => f !== not))); v.z = dice(); v.shape = Math.random(); v.p = Math.random() < .25 ? 'mono' : any(Object.keys(PALS)); v.m = any(MOVES); if (Math.random() < .4) v.hue = Math.random();
  v.freq = Math.pow(2, r(-1.1, 1.1)); v.warp = r(.05, .95); v.soft = clamp(v.soft + r(-.35, .35), 0, 1); v.rot = Math.random() < .4 ? 0 : r(-90, 90); v.cx = r(.25, .75); v.cy = r(.25, .75); if (Math.random() < .5) v.chroma = r(0, .7); v.speed = r(.4, 1.3); v.mirror = Math.random() < .2 ? 1 : 0; return v; }
const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
function turn(c, h) { if (!h) return c; const M = Math.max(...c), m = Math.min(...c), d = M - m; if (d < .02) return c; let H = M === c[0] ? (c[1] - c[2]) / d : M === c[1] ? 2 + (c[2] - c[0]) / d : 4 + (c[0] - c[1]) / d; H = (H / 6 + h + 1) % 1;
  const f = n => { const k = (n + H * 6) % 6; return M - d * clamp(Math.min(k, 4 - k), 0, 1); }; return [f(5), f(3), f(1)]; }
const inks = v => (v.barvy || PALS[v.p]).map(c => turn(rgb(c), v.hue % 1)), colors = v => { const c = inks(v); return [c[0], c[1], c[2], c[0]]; };

export { P, TEMPO, MOVES, PALS, FORMS, PRESET, preset, random, sanitize, inks, colors };

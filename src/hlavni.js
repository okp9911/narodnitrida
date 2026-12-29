// ---------------------------------------------------------------------------
// HLAVNÍ SOUBOR: ovládání, posílání na obrazovky, chůze koridorem
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import "./knihovny/qrcode.js";
import { spojeni } from './live.js';
import * as Forms from './nastaveni.js';
import { plakat } from './plakat.js';
import { nactiPisma } from './pisma/pisma.js';
import * as W3 from './koridor.js';
import { createVizualy } from './vizualy.js';

// ===================== NASTAVENÍ =====================
const SITE = location.hostname.endsWith('.github.io') ? location.origin + location.pathname : 'https://okp9911.github.io/narodnitrida/';   // adresa v QR kódu
const LIFE = 60;                                              // kolik sekund světlo žije
const BROKERS = window.NP_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ROOM = 'animuj/narodni-trida-7c41/v1';        // společný kanál telefonů a obrazovek
// Adresa bez konce = koridor metra. #tvorba (tam vede QR kód) = nástroj v telefonu. #obrazovka = koridor s pevnou kamerou, pro projektor.

const $ = id => document.getElementById(id), body = document.body, S = W3.S, N = 12, SA = .5625;
const KIOSK = location.hash === '#obrazovka', TEL = location.hash === '#tvorba', WIDE = matchMedia('(min-width:900px)'), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const now = () => performance.now() / 1000, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a);
const cv = $('gl'); let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.NP_TEST }); } catch (e) {}
if (!renderer) { $('err').hidden = false; $('intro').hidden = true; } else start();
function start() {

// ---------- three.js ----------
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.setPixelRatio(1);      // barvy počítají shadery samy
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .08, 100); camera.rotation.order = 'YXZ';
const E = createVizualy(renderer), anySane = Forms.sanitize;
// všech 12 obrazovek je v jedné textuře, 4 × 3 pole
const VELKE = WIDE.matches || KIOSK, AW = VELKE ? 3072 : 1536, AH = VELKE ? 4095 : 2730,      // jedno pole má poměr obrazovky 9 : 16
  TW = AW / W3.COLS, TH = Math.floor(AH / W3.ROWS);
const atlas = new THREE.WebGLRenderTarget(AW, AH, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });      // anisotropy = ostrý obraz i při pohledu ze strany
const fill = renderer => { renderer.setClearColor(0x000000, 1); renderer.clear(); };

// QR kód se zaoblenými tvary: body splývají do kapek, tři rohové značky jsou zaoblené čtverce
function qrTo(x, X, Y, S, okraj = 4) {
  const q = qrcode(0, 'L'); q.addData(SITE + '#tvorba'); q.make(); const n = q.getModuleCount(), c = S / (n + 2 * okraj), X0 = X + okraj * c, Y0 = Y + okraj * c;
  const kus = (a, b, w, h, r, barva) => { x.fillStyle = barva; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }, roh = (r, k) => (r < 7 || r > n - 8) && k < 7 || r < 7 && k > n - 8, je = (r, k) => r >= 0 && k >= 0 && r < n && k < n && !roh(r, k) && q.isDark(r, k);
  kus(X, Y, S, S, S * .1, '#fff');
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (je(r, k)) { const u = je(r - 1, k), d = je(r + 1, k), l = je(r, k - 1), p = je(r, k + 1), R = c * .5, z = c * .02; kus(X0 + k * c - z, Y0 + r * c - z, c + 2 * z, c + 2 * z, [u || l ? 0 : R, u || p ? 0 : R, d || p ? 0 : R, d || l ? 0 : R], '#15110c'); }
  for (const [r, k] of [[0, 0], [0, n - 7], [n - 7, 0]]) { const a = X0 + k * c, b = Y0 + r * c; kus(a, b, 7 * c, 7 * c, 1.7 * c, '#15110c'); kus(a + c, b + c, 5 * c, 5 * c, 1.0 * c, '#fff'); kus(a + 2 * c, b + 2 * c, 3 * c, 3 * c, .8 * c, '#15110c'); }
}
qrTo($('jq').getContext('2d'), 0, 0, 592);
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
const ostre = t => { t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
const platno = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; return t; };
const signT = platno(canvas(1024, 256, x => { x.fillStyle = '#f3a32a'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#fbf0d6'; x.fillRect(262, 0, 500, 150); x.fillStyle = '#16130f'; x.textAlign = 'center';
  x.font = '700 132px Helvetica,Arial'; for (const [t, X] of [['2', 131], ['1', 893]]) { x.fillStyle = '#fff'; x.beginPath(); x.arc(X, 150, 84, 0, 7); x.fill(); x.fillStyle = '#16130f'; x.fillText(t, X, 197); }
  x.font = '500 40px Helvetica,Arial'; x.fillText('Kolej', 131, 48); x.fillText('Kolej', 893, 48); x.fillText('Směr', 380, 90); x.fillText('Směr', 644, 90); x.font = '700 46px Helvetica,Arial'; x.fillText('Černý Most', 392, 218); x.fillText('Zličín', 672, 218); }));

// číslo obrazovky v rohu, podle něj člověk najde svůj vizuál
const cisla = {}, cislo = n => cisla[n] || (cisla[n] = platno(canvas(256, 192, x => { x.font = '700 150px "Helvetica Neue",Helvetica,Arial'; x.textBaseline = 'middle'; x.shadowColor = '#000c'; x.shadowBlur = 16; x.fillStyle = '#fff'; x.fillText(n, 20, 100); })));

// ---------- obrazovky: jeden velký obraz rozdělený na 12 polí ----------
const cell = n => { const i = n - 1; return [(i % W3.COLS) * TW, (i / W3.COLS | 0) * TH]; };
const mem = {}, lastT = {};              // paměť feedbacku pro každou obrazovku zvlášť
const memory = n => mem[n] || (mem[n] = E.make(VELKE ? 450 : 360, VELKE ? 800 : 640));
const pres = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const napis = E.material('uniform sampler2D T; uniform vec4 uR; void main(){ gl_FragColor = texture2D(T, (gl_FragCoord.xy - uR.xy)/uR.zw); }', ['T', 'uR'], pres);
const zhasni = E.material('uniform float uD, uH; uniform vec4 uR; void main(){ vec2 w = (gl_FragCoord.xy - uR.xy)/uR.zw; float l = exp(-pow((w.y - .5)/.0022, 2.))*smoothstep(0., .3, w.x)*smoothstep(1., .7, w.x); gl_FragColor = vec4(vec3(.75, .85, 1.)*l*uH, uD); }', ['uD', 'uH', 'uR'], pres);
if (TEL) nactiPisma(); const prvni = TEL ? null : plakat(E, qrTo), plakatT = new THREE.WebGLRenderTarget(TW, TH, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });      // plakát má vlastní obraz, aby se hýbal plynule
function paintTile(n, v, ph, a) {       // v = vizuál nebo null (čeká), a = jas 0–1
  const [x, y] = cell(n), t = now(), uR = [x, y, TW, TH]; if (v) { const st = memory(n);
    for (let i = Math.min(davka, st.rozjezd || 0); i > 0; i--, davka--) E.step(st, v, ph - st.rozjezd-- / 30, 1 / 30);      // rozjezd nového vizuálu po malých kouscích, aby se obraz nezasekl
    E.step(st, v, ph, clamp(t - (lastT[n] || 0), .004, .14)); lastT[n] = t; E.show(mem[n], x, y, TW, TH, atlas); } else { E.misto(x, y, TW, TH, atlas); fill(renderer); }
  const cis = n > 1 && { T: cislo(n), uR: [x + TW * .05, y + TH * .03, TW * .3, TH * .1266] };
  E.kresli(E.nastav(zhasni, { uD: 1 - a, uH: (1 - a) * (.55 + .25 * Math.sin(t * .9 + n * 1.7)), uR }));
  if (cis) E.kresli(E.nastav(napis, cis));
}

// ---------- systém: přidělování obrazovek, fronta, konec života ----------
const slots = {}, seen = new Set(), queue = []; let mine = null, flip = 0, nova = null, ceka = null;
const alive = s => s && now() - s.start < LIFE, on = n => n > 1 && alive(slots[n]);
const glow = s => { const a = now() - s.start; return clamp(Math.min(a / .5, (LIFE - a) / 3), 0, 1); };
const put = (n, v, age, ph, i, p) => { slots[n] = { v, start: now() - age, ph: ph || 0, i, p }; if (TEL) return; const st = memory(n); st.fresh = true; st.rozjezd = 44; };
// nejbližší volná obrazovka, přednost má ta před člověkem
function pick(x, z, ahead) { const f = S.filter(s => s.n > 1 && !alive(slots[s.n])); if (!f.length) return 0;
  const cost = s => Math.hypot(s.x - x, s.z - z) + (ahead && (s.z - z) * ahead < 1 ? 14 : 0); return f.sort((a, b) => cost(a) - cost(b))[0].n; }
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
function submit(job) {                  // job: { v, x, z, ahead, mine, ph, p } p = kdy člověk stiskl Poslat
  job.p = job.p || Date.now(); const n = pick(job.x, job.z, job.ahead); if (!n) { if (job.mine) mine = null; queue.push(job); return 0; } light(n, job); return n; }
function light(n, job) { const i = uid(); put(n, job.v, 0, job.ph, i, job.p);
  if (job.mine) { const m = mine = { n, od: now(), ok: false, i, job, zprava: { i, n, t: Date.now(), p: job.p, v: job.v } }; seen.add(i); net.send(n, m.zprava, () => { m.ok = true; }); } }
const net = spojeni(BROKERS, ROOM, (m, old) => {
  if (!m || typeof m.i !== 'string' || seen.has(m.i) || !Number.isInteger(m.n) || m.n < 2 || m.n > N) return;
  const v = anySane(m.v); if (!v) return; if (seen.size > 500) seen.clear(); seen.add(m.i);
  const age = old ? Math.max(0, (Date.now() - m.t) / 1000) : 0; if (!(age < LIFE - 4)) return;
  // Dva lidé na jedné obrazovce: zůstane ten, kdo stiskl dřív. Všechny telefony i metro rozhodnou stejně.
  const s = slots[m.n], p = Number.isFinite(m.p) ? m.p : m.t, muj = mine && mine.n === m.n && s && s.i === mine.i;
  if (alive(s) && s.i && (s.p < p || s.p === p && s.i < m.i)) { if (muj) { const z = mine, posli = () => { if (mine === z) net.send(z.n, z.zprava); }; posli(); setTimeout(posli, 1500); } return; }      // já jsem dřív: zprávu zopakuji, ať na serveru zůstane moje
  const uhnout = muj && alive(s) ? mine.job : null; put(m.n, v, age, 0, m.i, p);
  if (uhnout) { mine = null; submit(uhnout); }      // druhý byl dřív: jdu na další volnou nebo do fronty
  if (!old) nova = { n: m.n, t: now() }; if (KIOSK && !old) visit(m.n);
});

// ---------- kamera a chůze ----------
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
const vfov = asp => asp < 1 ? 1.14 : .93;
const dirOf = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
const PHOTO = { x: -.9, y: 1.72, z: 0, yaw: -.134, pitch: -.039 };       // odkud a kam mířil foťák na původní fotce
const eye = { ...PHOTO }; let move = null, bob = 0, stick = [0, 0]; const keys = new Set();
const look = (x, y, z, X, Y, Z) => ({ x, y, z, yaw: Math.atan2(X - x, -(Z - z)), pitch: Math.atan2(Y - y, Math.hypot(X - x, Z - z)) });
const near = n => { const s = S[n - 1], tall = rect.asp < 1; return look(-s.side * (tall ? .7 : .3), 1.62, clamp(s.z + (tall ? 3.3 : 3.5), -35, 4), s.side * (tall ? 3.3 : 2.4), tall ? 1.2 : 1.45, s.z - (tall ? .1 : .7)); };
const face = (n, k) => { const s = S[n - 1], t = Math.tan(vfov(rect.asp) / 2), d = Math.min(W3.SH / 2 / t, W3.SW / 2 / t / rect.asp) * (k || .97); return { x: s.x - s.side * d, y: W3.YB + W3.SH / 2, z: s.z, yaw: s.side * Math.PI / 2, pitch: 0 }; };
const scan = n => { const s = S[n - 1], d = W3.SH * .58 / Math.tan(vfov(rect.asp) / 2); return { x: s.x - s.side * Math.min(d, 5), y: W3.YB + W3.SH / 2, z: s.z, yaw: s.side * Math.PI / 2, pitch: 0 }; };     // celá obrazovka zpříma
const glide = (to, sec) => { let dy = to.yaw - eye.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); move = { a: { ...eye }, b: { ...to, yaw: eye.yaw + dy }, t: now(), d: CALM ? .01 : sec }; };
let kT; const home = () => rect.asp < 1 ? { x: 0, y: 1.72, z: 3, yaw: 0, pitch: -.02 } : { ...PHOTO };

const zacatek = () => rect.asp < 1 ? near(1) : { x: -1.2, y: 1.6, z: -2.3, yaw: -.96, pitch: -.025 };      // první pohled: QR kód se dá hned naskenovat
const visit = n => { glide(near(n), 3); clearTimeout(kT); kT = setTimeout(() => glide(home(), 4), 10000); };
function step(dt, t) {
  if (move) { const k = Math.min(1, (t - move.t) / move.d), e = k * k * k * (k * (k * 6 - 15) + 10); for (const q in eye) eye[q] = move.a[q] + (move.b[q] - move.a[q]) * e; if (k >= 1) move = null; return; }
  if (mode !== 'corr' || KIOSK) return;
  let f = stick[1], r = stick[0]; if (keys.has('KeyW') || keys.has('ArrowUp')) f++; if (keys.has('KeyS') || keys.has('ArrowDown')) f--; if (keys.has('KeyD')) r++; if (keys.has('KeyA')) r--;
  if (keys.has('ArrowLeft')) eye.yaw -= dt * 1.5; if (keys.has('ArrowRight')) eye.yaw += dt * 1.5;
  const l = Math.hypot(f, r), sp = (keys.has('ShiftLeft') ? 5 : 2.6) * Math.min(1, l) / (l || 1);
  const nx = eye.x + (Math.sin(eye.yaw) * f + Math.cos(eye.yaw) * r) * sp * dt, nz = eye.z + (-Math.cos(eye.yaw) * f + Math.sin(eye.yaw) * r) * sp * dt;
  if (Math.abs(eye.x) > 2.75) { eye.x = clamp(nx, -6.6, 6.6); eye.z = clamp(nz, W3.OB + .35, W3.OA - .35); }        // v průchodu k nástupišti
  else { eye.z = clamp(nz, -35.5, 4); const gate = eye.z < W3.OA - .35 && eye.z > W3.OB + .35; eye.x = clamp(nx, gate ? -6.6 : -2.6, gate ? 6.6 : 2.6); }
  if (l) bob += dt * sp * 3.4; eye.y += (1.72 + (CALM ? 0 : .018 * Math.sin(bob) * Math.min(1, l)) - eye.y) * Math.min(1, dt * 10);
}

// ---------- editor ----------
let phase = 0, prev = now(), vis = Forms.preset('fraktal'); const pre = WIDE.matches ? E.make(540, 960) : E.make(405, 720), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const aimDot = () => { $('dot').style.left = vis.cx * 100 + '%'; $('dot').style.top = vis.cy * 100 + '%'; };
const view = $('view'), frameB = $('frame'), aim = e => pad(e);
view.onpointerdown = e => { view.setPointerCapture(e.pointerId); view.classList.add('on'); body.classList.add('taha'); aim(e); }; view.onpointermove = e => { if (view.hasPointerCapture(e.pointerId)) aim(e); }; view.onpointerup = view.onpointercancel = () => { view.classList.remove('on'); body.classList.remove('taha'); };
const FN = { fraktal: 'Fraktál', mrizky: 'Mřížky', mycelium: 'Mycelium', zare: 'Záře' }, MN = { plynuti: 'Plynutí', pulz: 'Pulz', rotace: 'Rotace', vlneni: 'Vlnění', stekani: 'Stékání', dech: 'Dech', skoky: 'Skoky' }, PN = { puvodni: 'původní', mono: 'černobílá', fialova: 'fialová', noc: 'noční modrá', zele: 'růžová', petrol: 'petrolejová', cervena: 'červená', zahrada: 'zelená', svetlo: 'světelná', limetka: 'limetková', ocel: 'ocelová' };
const TUNE = [['shape', 'Tvar'], ['freq', 'Frekvence'], ['warp', 'Deformace'], ['speed', 'Rychlost'], ['soft', 'Měkkost'], ['hue', 'Posun barev'], ['rot', 'Natočení'], ['chroma', 'RGB posun'], ['grain', 'Zrno']];
const pad = e => { const b = frameB.getBoundingClientRect(); vis.cx = clamp((e.clientX - b.left) / b.width, 0, 1); vis.cy = clamp((e.clientY - b.top) / b.height, 0, 1); aimDot(); $('tip').classList.add('off'); };
const pics = {}, inks = {}, moves = {}, tune = {}, press = (o, x) => { for (const k in o) o[k].setAttribute('aria-pressed', k === x); };
const mark = () => { press(pics, vis.f); press(inks, vis.p); press(moves, vis.m); mir.setAttribute('aria-pressed', !!vis.mirror); for (const k in tune) { tune[k].value = vis[k]; plnost(k); } aimDot(); }, rucky = {}, plnost = k => { const p = (vis[k] - Forms.P[k][0]) / (Forms.P[k][1] - Forms.P[k][0]); rucky[k].style.setProperty('--v', p); rucky[k].textContent = k === 'rot' ? Math.round(vis[k]) + '°' : Math.round(p * 100) + '%'; }, mir = el('button', 'mir', 'Zrcadlení');
let toDraw = [], ownInk = false; {
  for (const f of Forms.FORMS) { const b = el('button'), c = el('canvas'); c.width = 150; c.height = 155; b.append(c, FN[f]); b.onclick = () => { const p = vis.p, h = vis.hue; vis = f === vis.f ? Forms.random('', f) : Forms.preset(f); if (ownInk) { vis.p = p; vis.hue = h; } mark(); }; pics[f] = b; $('pics').append(b); toDraw.push(f); }
  for (const p in Forms.PALS) { const c = Forms.PALS[p], b = el('button'); b.style.background = `conic-gradient(${c[1]} 0 25%,${c[2]} 0 50%,${c[3]} 0 75%,${c[0]} 0)`; b.setAttribute('aria-label', 'Barvy: ' + PN[p]); b.onclick = () => { vis.p = p; vis.hue = 0; ownInk = true; mark(); }; inks[p] = b; $('inks').append(b); }
  for (const m of Forms.MOVES) { const b = el('button', '', MN[m]); b.onclick = () => { vis.m = m; mark(); }; moves[m] = b; $('moves').append(b); } mir.onclick = () => { vis.mirror = vis.mirror ? 0 : 1; mark(); };
  // posuvník: název vlevo, vpravo průsvitný proužek a bílá ručka s hodnotou
  const KAM = { hue: 'barvy', chroma: 'barvy', speed: 'pohyb' };
  for (const [k, n] of TUNE) { const [a, b] = Forms.P[k], l = el('label', 'pos'), d = el('span', 'draha'), h = el('b'), i = el('input'); i.type = 'range'; i.min = a; i.max = b; i.step = (b - a) / 200; i.id = 't-' + k; i.oninput = () => { vis[k] = +i.value; plnost(k); }; d.append(h, i); l.append(el('span', '', n), d); tune[k] = i; rucky[k] = h; l.style.order = TUNE.findIndex(x => x[0] === k); $('s-' + (KAM[k] || 'tvar')).append(l); }
  $('s-tvar').append(mir);
  $('easy').addEventListener('pointerdown', e => { if (e.target.type === 'range') body.classList.add('meni'); }); for (const u of ['pointerup', 'pointercancel']) addEventListener(u, () => body.classList.remove('meni'));
  mark(); }
const small = E.make(225, 400);
function picture() { const f = toDraw.shift(); small.fresh = true; E.warm(small, Forms.preset(f), 3); E.show(small, 0, -44, 150, 267); pics[f].firstChild.getContext('2d').drawImage(cv, 0, cv.height - 180, 150, 155, 0, 0, 150, 155); }
$('rand').onclick = () => { vis = Forms.random(vis.f); mark(); };

// ---------- režimy ----------
let mode = 'intro';     // telefon: intro -> edit (nástroj) -> done (kde vizuál svítí); počítač: corr (koridor), případně edit
const setMode = m => { mode = m; body.className = m + (KIOSK ? ' kiosk' : ''); $('intro').hidden = m !== 'intro'; $('ui').hidden = m !== 'edit'; $('done').hidden = m !== 'done'; $('hud').hidden = m !== 'corr' || KIOSK; layout(); };
const say = (a, b) => { if ($('msg').textContent !== a) $('msg').textContent = a; if ($('sub').textContent !== (b || '')) $('sub').textContent = b || ''; };
$('start').onclick = () => setMode('edit'); $('again').onclick = $('dalsi').onclick = () => setMode('edit'); if (!WIDE.matches) $('again').textContent = 'Vytvořit tady'; $('zpet').hidden = TEL; $('zpet').onclick = () => setMode('corr');
// mapa koridoru shora pro telefon: dole začátek, vpředu tma
const mapa = {}; { const NS = 'http://www.w3.org/2000/svg', g = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; }, m = $('mapa'), Y = z => -z * 9.6;
  g('path', { d: 'M28 2V278M92 2V278'.replace(/2V/g, '8V'), class: 'stena', transform: 'matrix(1 0 0 -1 0 286)' }, m);
  for (const s of S) { const y = 286 - Y(s.z), l = s.side < 0; mapa[s.n] = g('g', {}, m); g('rect', { x: l ? 28 : 84, y: y - 4.7, width: 8, height: 9.4, rx: 2.5 }, mapa[s.n]); g('text', { x: l ? 21 : 99, y: y + 4, 'text-anchor': l ? 'end' : 'start' }, mapa[s.n]).textContent = s.n === 1 ? 'QR' : s.n; } mapa[1].setAttribute('class', 'qr'); }
const kde = n => { for (const k in mapa) if (k > 1) mapa[k].setAttribute('class', +k === n ? 'tady' : k > 2 && n > 2 && S[k - 1].frame === S[n - 1].frame ? 'vedle' : ''); };
const cesta = n => { const s = S[n - 1]; return n === 2 ? 'Hned vedle QR kódu.' : (s.side < 0 ? 'Vlevo' : 'Vpravo') + ', asi ' + Math.round(S[0].z - s.z) + ' metrů od QR kódu.'; };
let last = -99;
$('send').onclick = () => {
  if (now() - last < 2) return; last = now();
  const v = anySane(Object.assign(JSON.parse(JSON.stringify(vis)), E.pose(pre)));
  $('flash').classList.remove('f'); void $('flash').offsetWidth; $('flash').classList.add('f');
  if (TEL) { ceka = { v, od: now(), p: Date.now() }; mine = null; fin = -99; setMode('done'); status(now()); return; }
  const n = submit({ v, x: eye.x, z: eye.z - 2, ahead: Math.cos(eye.yaw) > 0 ? -1 : 1, mine: true, ph: 0 }); if (!n) mine = { n: 0 };
  setMode('corr'); keys.clear(); stick = [0, 0]; clearTimeout(kT);
  if (n) { move = null; Object.assign(eye, face(n)); kT = setTimeout(() => glide(near(n), 4), CALM ? 0 : 1200); } else Object.assign(eye, zacatek());
};
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.target.type === 'range' || mode !== 'corr') return; clearTimeout(kT); if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { keys.add(e.code); if (e.code !== 'ShiftLeft') move = null; if (e.code.startsWith('Arrow')) e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
let dr = null;
cv.onpointerdown = e => { if (KIOSK || mode !== 'corr') return; clearTimeout(kT); dr = { x: e.clientX, y: e.clientY, X: e.clientX, Y: e.clientY, m: 0 }; cv.setPointerCapture(e.pointerId); };
cv.onpointermove = e => { if (!dr) return; dr.m = Math.max(dr.m, Math.hypot(e.clientX - dr.X, e.clientY - dr.Y)); if (dr.m < 6) return; move = null; const k = vfov(rect.asp) / rect.h; eye.yaw -= (e.clientX - dr.x) * k; eye.pitch = clamp(eye.pitch + (e.clientY - dr.y) * k, -.9, .9); dr.x = e.clientX; dr.y = e.clientY; };
cv.onpointercancel = () => dr = null;
cv.onpointerup = e => { const d = dr; dr = null; if (!d || d.m > 6) return;        // click: step up to a screen, or walk to that spot on the floor
  const f = dirOf(eye.yaw, eye.pitch), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), t = Math.tan(vfov(rect.asp) / 2), px = ((e.clientX - rect.x) / rect.w * 2 - 1) * t * rect.asp, py = (1 - e.clientY / rect.h * 2) * t, v = unit(f.map((q, i) => q + r[i] * px + u[i] * py)), s = v[0] < 0 ? -1 : 1, tx = (s * W3.GX - eye.x) / v[0], hz = eye.z + v[2] * tx, hy = eye.y + v[1] * tx;
  const hit = S.find(q => q.side === s && Math.abs(q.z - hz) < W3.SW / 2 && hy > W3.YB && hy < W3.YB + W3.SH);
  if (hit) { glide(scan(hit.n), 1.6); return; }
  if (v[1] < -.03) { const k = -eye.y / v[1], deep = Math.abs(eye.x) > 2.75, X = eye.x + v[0] * k, Z = eye.z + v[2] * k, gate = z => z < W3.OA - .35 && z > W3.OB + .35, side = deep || (gate(Z) && gate(eye.z)), x = clamp(X, side ? -6.4 : -2.4, side ? 6.4 : 2.4), z = deep ? clamp(Z, W3.OB + .4, W3.OA - .4) : clamp(Z, -35, 4); glide({ x, y: 1.72, z, yaw: eye.yaw, pitch: eye.pitch * .4 }, clamp(Math.hypot(x - eye.x, z - eye.z) / 3.2, .5, 5)); } };
const joy = $('joy'); joy.onpointerdown = e => { clearTimeout(kT); joy.setPointerCapture(e.pointerId); joy.onpointermove(e); }; joy.onpointermove = e => { if (!joy.hasPointerCapture(e.pointerId)) return; move = null; const b = joy.getBoundingClientRect(), x = clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1), y = clamp((e.clientY - b.top) / b.height * 2 - 1, -1, 1); stick = [x, -y]; joy.firstElementChild.style.transform = `translate(${x * 26}px,${y * 26}px)`; };
joy.onpointerup = joy.onpointercancel = () => { stick = [0, 0]; joy.firstElementChild.style.transform = ''; };

// ---------- vykreslování ----------
let W = 1, H = 1, q = Math.min(devicePixelRatio || 1, 2), rect = { x: 0, w: 1, h: 1, asp: 1 };
// náhled 9 : 16: v telefonu vyplní celou plochu, na počítači stojí vedle panelu
function ramec() { const b = view.getBoundingClientRect(); let w, h, x; if (WIDE.matches) { h = b.height - 56; w = h * 9 / 16; x = 430 + (b.width - 430 - w) / 2; } else { h = Math.max(b.height, b.width * 16 / 9); w = h * 9 / 16; x = (b.width - w) / 2; } Object.assign(frameB.style, { width: w + 'px', height: h + 'px', left: x + 'px', top: (b.height - h) / 2 + 'px' }); }
function layout() { if (mode === 'edit') ramec(); W = innerWidth; H = innerHeight; const w = Math.round(W * q), h = Math.round(H * q); if (cv.width !== w || cv.height !== h) renderer.setSize(w, h, false); rect = { x: 0, w: W, h: H, asp: W / H }; }
addEventListener('resize', layout);
const area = (x, y, w, h) => { return [Math.round(x * q), Math.round((H - y - h) * q), Math.round(w * q), Math.round(h * q)]; };
const col = new Float32Array(36), U = { uE: { value: camera.position }, uAt: { value: atlas.texture }, uPl: { value: plakatT.texture }, uSg: { value: ostre(signT) }, uC: { value: col }, uLit: { value: 1 }, uExpo: { value: 1 }, uPap: { value: 4 } }; if (!TEL) W3.loadKoridor(U).then(m => scene.add(m));      // telefon model nenačítá, je rychlejší
let first = true;
function corridor(t) {
  if (first || t - malovano > .03) { malovano = t; davka = 3; if (first || Math.abs(eye.z - S[0].z) < 9 || flip % 4 === 0) prvni.zivot(t); E.misto(0, 0, TW, TH, plakatT); prvni.kresli([0, 0, TW, TH], t); obrazovky(t); renderer.setRenderTarget(null); }      // obrazovky nejvýš 30× za sekundu, chůze plynule
  camera.position.set(eye.x, eye.y, eye.z); camera.rotation.set(eye.pitch, -eye.yaw, 0); camera.fov = vfov(rect.asp) * 180 / Math.PI; camera.aspect = rect.asp; camera.updateProjectionMatrix();
  renderer.setViewport(...area(0, 0, W, H)); fill(renderer); renderer.render(scene, camera);
  if (nahrat.length && !TEL && tick % 20 === 0) { small.fresh = true; E.step(small, Forms.preset(nahrat.shift()), 1, .02); renderer.setRenderTarget(null); }      // shadery vizuálů se připraví předem
}
let malovano = 0, davka = 0; const nahrat = [...Forms.FORMS];
function obrazovky(t) {
  const act = S.map(s => s.n).filter(on).sort((a, b) => Math.abs(S[a - 1].z - eye.z) - Math.abs(S[b - 1].z - eye.z)), todo = new Set(first ? S.map(s => s.n) : [...(VELKE ? [...act.slice(0, 2), ...(act.length > 5 ? [0, 1] : [0]).map((i, _, a) => act[2 + (flip * a.length + i) % Math.max(1, act.length - 2)] || 1)] : [act[0] || 1, act[1 + flip % Math.max(1, act.length - 1)] || 1]), 1 + flip % N, ...(flip % 2 ? [1] : [])]); if (!act.length && flip % 3) { flip++; return; }     // nic nesvítí: kreslí se jen občas
  flip++; first = false;
  const posledni = [...todo].pop(); atlas.texture.generateMipmaps = false;
  for (const n of todo) { atlas.texture.generateMipmaps = n === posledni; const s = slots[n]; if (n === 1) { E.misto(...cell(1), TW, TH, atlas); prvni.kresli([...cell(1), TW, TH], t); } else if (on(n)) paintTile(n, s.v, s.ph + t - s.start, glow(s)); else paintTile(n, null, 0, 0); }
  renderer.setRenderTarget(null);
  col.fill(0); col.set(prvni.svetlo); for (const s of S) { const v = s.n > 1 && on(s.n) ? slots[s.n].v : null; if (!v) continue; const a = glow(slots[s.n]), cs = Forms.colors(v); for (let i = 0; i < 3; i++) col[(s.n - 1) * 3 + i] = a * Math.pow((cs[0][i] + cs[1][i] + cs[2][i] + cs[3][i]) / 4, 2) * .8; }
}
function status(t) {
  if (ceka && net.pripraveno()) { const { v, p } = ceka; ceka = null; submit({ v, p, x: S[0].x, z: S[0].z, ahead: -1, mine: true, ph: 0 }); }
  if (queue.length) { const j = queue[0], n = pick(j.x, j.z, j.ahead); if (!n) j.po = 0; else if (!j.po) j.po = t + Math.random() * 1.5; else if (t >= j.po) { queue.shift(); light(n, j); } }      // malá náhodná pauza, aby čekající telefony nevyrazily naráz
  if (queue.length > 12) { const i = queue.findIndex(j => !j.mine); if (i >= 0) queue.splice(i, 1); }
  const pos = queue.findIndex(j => j.mine) + 1, left = mine && mine.n && alive(slots[mine.n]) ? Math.ceil(LIFE - (t - slots[mine.n].start)) : 0;
  if (TEL) { hlaseni(t, pos, left); return; }
  if (pos) say('Všechny obrazovky svítí', 'Jsi ve frontě: ' + pos + '.');
  else if (left) say('Tvůj vizuál svítí na obrazovce ' + mine.n, 'Zhasne za ' + left + ' s'); else if (mine) { mine = null; fin = t; }
  else if (nova && t - nova.t < 10) say('Nový vizuál na obrazovce ' + nova.n, 'Najdi ji v koridoru.');
  else if (t - fin < 8) say('Tvůj vizuál zhasl', 'Nic se neukládá.');
  else say('Naskenuj kód na plakátu', 'V telefonu vytvoříš vizuál a pošleš ho sem.');
}
// co ukazuje telefon po odeslání
const pis = (id, x) => { if ($(id).textContent !== x) $(id).textContent = x; };
function hlaseni(t, pos, left) {
  const chyba = ceka && t - ceka.od > 12 || mine && !mine.ok && t - mine.od > 12;
  if (mine && !left && !pos) { if (mine.ok) fin = t; mine = null; }
  const n = mine && mine.ok && left && t - mine.od > 1.2 ? mine.n : 0; kde(n); $('mapa').style.visibility = n ? '' : 'hidden';
  if (n) { pis('dt', 'Hotovo! Tvůj vizuál je na obrazovce ' + n); pis('dp', cesta(n)); pis('dc', 'Svítí ještě ' + left + ' s'); }
  else if (chyba) { pis('dt', 'Nejde to odeslat'); pis('dp', 'Zkontroluj připojení k internetu. Zkoušíme to dál.'); pis('dc', ''); }
  else if (pos) { pis('dt', 'Všechny obrazovky svítí'); pis('dp', 'Počkej chvilku, jsi ve frontě.'); pis('dc', ''); }
  else if (fin > 0) { pis('dt', 'Tvůj vizuál zhasl'); pis('dp', 'Každý svítí minutu. Můžeš poslat další.'); pis('dc', ''); }
  else { pis('dt', 'Odesílám…'); pis('dp', ''); pis('dc', ''); }
}
const QMAX = q, QMIN = Math.max(Math.min(1, QMAX), QMAX * .6); let zpet = 0; let fin = -99, posl = 0, slow = 0, tick = 0;
function frame() {
  const t = now(), dt = Math.min(.1, t - prev); prev = t; phase += dt; tick++;
  slow = slow * .95 + dt * .05; if (tick % 90 === 0 && !window.NP_TEST) {      // pomalé zařízení: rozlišení se po krocích sníží, nikdy ne pod QMIN, a když je výkon dobrý, zase se vrátí
    if (slow > .025 && U.uPap.value > 2) U.uPap.value = 2; else if (slow > .025 && q > QMIN) { q = Math.max(QMIN, q * .85); layout(); } else if (slow < .019 && q < QMAX && zpet < 3) { zpet++; q = Math.min(QMAX, q / .85); layout(); } }
  if (mode !== 'corr') E.step(pre, vis, phase, clamp(dt, .004, .05)); if (mode === 'edit') { if (toDraw.length) picture(); }
  if (mode !== 'corr') { renderer.setRenderTarget(null); renderer.setViewport(0, 0, cv.width, cv.height); renderer.setClearColor(0x09090a, 1); renderer.clear();
    if (mode !== 'edit') { const k = Math.max(W / 9, H / 16), w = k * 9, h = k * 16, a = area((W - w) / 2, (H - h) / 2, w, h); E.show(pre, ...a); } else { const b = frameB.getBoundingClientRect(); if (WIDE.matches) { const o = view.getBoundingClientRect(), w = Math.max(o.width, o.height * 9 / 16), h = w * 16 / 9; E.show(pre, ...area(o.left + (o.width - w) / 2, o.top + (o.height - h) / 2, w, h)); } E.show(pre, ...area(b.left, b.top, b.width, b.height)); } if (mode === 'done' && t - posl > .25) { posl = t; status(t); } }
  else { step(dt, t); corridor(t);
    if (t - posl > .25) { posl = t; status(t); } }
  if (!window.NP_HOLD) requestAnimationFrame(frame);
}
setMode(TEL ? 'intro' : 'corr'); if (!TEL) Object.assign(eye, KIOSK ? home() : zacatek()); if (KIOSK) $('join').hidden = false;
addEventListener('hashchange', () => location.reload());
window.__np = { Forms, set: v => { vis = v; mark(); }, put, slots, net, S, eye, frame, glide, near, face, queue };
requestAnimationFrame(frame);
}

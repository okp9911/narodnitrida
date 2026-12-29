// ---------------------------------------------------------------------------
// VIZUÁLY v three.js. Každý vizuál je ShaderMaterial, který se nakreslí na
// jeden trojúhelník přes celou plochu do textury (WebGLRenderTarget).
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { RGBShiftShader } from 'three/addons/shaders/RGBShiftShader.js';   // hotový efekt z three.js
import { FilmShader } from 'three/addons/shaders/FilmShader.js';           // hotový efekt z three.js
import sum from 'glsl-noise/simplex/3d.glsl';                    // open source: webgl-noise, MIT
import spolecne from './vizualy/_spolecne.glsl';
import { sitTop } from './site/top.js';
import { geometricFractals } from './site/geometric-fractals.js';
import { glowingGradient } from './site/glowing-gradient.js';
import { mycelium } from './site/mycelium-pattern.js';
import { pixelsortGrids } from './site/pixelsort-grids.js';
import sprej from './vizualy/sprej.glsl';
import { P, TEMPO, inks } from './nastaveni.js';

// jeden průchod: barva každého pixelu se spočítá najednou
const GLSL = { sprej };      // vizuály z jednoho shaderu
// celé sítě přepsané z TouchDesigneru
const SITE = { fraktal: geometricFractals, mrizky: pixelsortGrids, mycelium, zare: glowingGradient };
// výstup sítě: pohyb, natočení, zrcadlení a paleta. Paleta Původní nechá barvy díla.
const VYSTUP = `uniform sampler2D uData; uniform float uPuv; void main(){ vec2 p = dom(uvp()) + uDr*.5, u = abs(mod(p/vec2(1.125, 2.)*.90 + .5 - 1., 2.) - 1.); vec3 f = clamp(texture2D(uData, u).rgb, 0., 1.); float l = lum(f); gl_FragColor = vec4(mix(mix(c0, band(clamp(l*1.25, 0., 1.)), smoothstep(.05, .35, l)), f, uPuv), 1.); }`;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createVizualy(renderer) {
  // plocha, na kterou se kreslí: jeden trojúhelník větší než obraz
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const plocha = new THREE.Mesh(geo), scena = new THREE.Scene(), kamera = new THREE.Camera(); plocha.frustumCulled = false; scena.add(plocha);
  const kresli = mat => { plocha.material = mat; renderer.render(scena, kamera); };

  const material = (kod, names, extra) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: kod, uniforms: Object.fromEntries(names.map(n => [n, { value: 0 }])), ...extra });
  const JM = ['uRes', 'uC', 'uT', 'uFreq', 'uWarp', 'uSoft', 'uRot', 'uMir', 'uBeat', 'uWave', 'uDrip', 'uSwirl', 'uShk', 'uPh', 'uShape', 'uDr', 'sa', 'sb', 'c0', 'c1', 'c2', 'c3', 'c4', 'uPrev', 'uData', 'uDt', 'uFirst', 'uSize', 'uGain', 'uPuv'], mats = {};
  const uvod = sum.replace(/#pragma glslify.*/, '') + spolecne, uloz = (k, f) => mats[k] || (mats[k] = f());
  const mat = f => uloz(f, () => material(uvod + GLSL[f], JM));
  // dokončení: RGB posun a filmové zrno jsou efekty dodávané s three.js
  const efekt = E => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: E.vertexShader, fragmentShader: E.fragmentShader, uniforms: THREE.UniformsUtils.clone(E.uniforms) });
  const rgb = efekt(RGBShiftShader), zrno = efekt(FilmShader);
  const nastav = (m, o) => { for (const k in o) if (m.uniforms[k]) m.uniforms[k].value = o[k]; return m; };

  // S = paměť jednoho obrazu
  const make = (w, h) => ({ w, h, rt: new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), rt2: new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), fresh: true });

  // jeden snímek vizuálu v do paměti S
  function step(S, v, t, dt) { S.v = v;
    // hodnoty na obraze dojíždějí za posuvníky, nic neskáče
    if (S.fresh || !S.c || S.c.f !== v.f) { S.fresh = false; S.prvni = true; S.c = Object.assign({}, v, { z: v.z.slice() }); S.ink = inks(v); S.go = { nt: v.at + t * v.speed * TEMPO, dx: v.dx, dy: v.dy, sp: v.sp }; S.mo = null; }
    const c = S.c, G = S.go, e = 1 - Math.exp(-dt * 9), to = (a, b) => a + (b - a) * e; for (const k in P) c[k] = to(c[k], v[k]); c.z = c.z.map((x, i) => to(x, v.z[i])); S.ink = inks(v).map((q, i) => q.map((x, j) => to(S.ink[i][j], x)));
    const d = dt * c.speed * TEMPO, m = v.m, T = G.nt += d, i = Math.floor(T * 1.1), h = n => { const x = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x); };
    if (m === 'plynuti') { const a = .9 + v.z[0] * 3; G.dx += Math.cos(a) * d * .24; G.dy += Math.sin(a) * d * .24; } if (m === 'stekani') G.dy += d * .42; if (m === 'rotace') G.sp += d * .34;
    const want = { beat: m === 'dech' ? Math.exp(.34 * Math.sin(T * 1.1)) : m === 'skoky' ? .7 + .9 * h(1) : m === 'pulz' ? 1 + .14 * Math.sin(Math.PI * ((T * .7) % 1)) ** 2 : 1, wave: m === 'vlneni' ? .13 : 0, drip: m === 'stekani' ? .38 : 0, swirl: m === 'rotace' ? 1.3 * Math.sin(T * .5) : 0, shk: m === 'pulz' ? .5 : 0, jx: m === 'skoky' ? h(2) * 1.6 - .8 : 0, jy: m === 'skoky' ? h(3) * 1.6 - .8 : 0, jr: m === 'skoky' ? Math.floor(h(4) * 5 - 2) * Math.PI / 4 : 0 };
    if (!S.mo) S.mo = want; const M = S.mo, e2 = 1 - Math.exp(-dt * (m === 'skoky' ? 3.5 : 4)); for (const k in M) M[k] += (want[k] - M[k]) * e2;
    const C = S.ink;
    const U = { uRes: [S.w, S.h], uC: [(c.cx - .5) * 1.125, (.5 - c.cy) * 2], uT: T, uFreq: c.freq, uWarp: c.warp, uSoft: c.soft, uShape: c.shape, uRot: c.rot * Math.PI / 180 + G.sp % (Math.PI * 2) + M.jr, uMir: v.mirror, uBeat: M.beat, uWave: M.wave, uDrip: M.drip, uSwirl: M.swirl, uShk: M.shk, uPh: (T * .7) % 1,
      uDr: [G.dx + M.jx, G.dy + M.jy], sa: c.z.slice(0, 4), sb: c.z.slice(4), c0: C[0], c1: C[1], c2: C[2], c3: C[3], c4: C[4], uDt: dt, uFirst: S.prvni ? 1 : 0 };
    const X = SITE[v.f];
    if (X) { if (!S.top || S.topf !== v.f) { if (S.top) S.top.uvolni(); S.top = null; S.topf = v.f; } S.top = S.top || sitTop(renderer, kresli, S.w, S.h); if (S.prvni) S.top.vycisti(); const ven = X(S.top, c, T, dt, m === 'pulz' ? .45 * Math.sin(Math.PI * ((T * .7) % 1)) ** 2 : m === 'skoky' ? .25 * Math.sin(Math.PI * ((T * 1.1) % 1)) ** 2 : 0);
      renderer.setRenderTarget(S.rt); kresli(nastav(uloz('vystup', () => material(uvod + VYSTUP, JM)), { ...U, uDr: m === 'plynuti' ? [0, 0] : U.uDr, uData: ven.texture, uPuv: v.p === 'puvodni' ? 1 : 0 })); }
    else { renderer.setRenderTarget(S.rt); kresli(nastav(mat(v.f), { ...U, uPuv: v.p === 'puvodni' ? 1 : 0 })); }
    S.prvni = false;
    nastav(rgb, { tDiffuse: S.rt.texture, amount: .03 * c.chroma, angle: .13 }); renderer.setRenderTarget(S.rt2); kresli(rgb); renderer.setRenderTarget(null); }

  // výsledek na dané místo: na stránku, nebo do pole velké textury s obrazovkami
  function show(S, x, y, w, h, cil) { nastav(zrno, { tDiffuse: S.rt2.texture, intensity: S.v.grain * 1.4, time: performance.now() / 997 % 10, grayscale: false }); misto(x, y, w, h, cil); kresli(zrno); }
  function misto(x, y, w, h, cil) { if (cil) { cil.viewport.set(x, y, w, h); cil.scissor.set(x, y, w, h); cil.scissorTest = true; renderer.setRenderTarget(cil); } else { renderer.setRenderTarget(null); renderer.setViewport(x, y, w, h); } }
  const pose = S => S.go ? { at: S.go.nt, dx: S.go.dx, dy: S.go.dy, sp: S.go.sp } : {};
  return { make, step, show, misto, kresli, material, nastav, pose, warm: (S, v, t) => { const n = SITE[v.f] ? (S.w < 260 ? 30 : 45) : 1; for (let i = n; i > 0; i--) step(S, v, t - i / 30, n > 1 ? 1 / 30 : .02); } };
}

// ---------------------------------------------------------------------------
// PLAKÁT na první obrazovce: slovo ANIMUJ, které se samo hýbe, a QR kód.
// Texty, barvy a rychlost se mění tady.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import * as Forms from './nastaveni.js';

export const PLAKAT = {
  slovo: 'ANIMUJ',
  dole: ['Naskenuj a vytvoř', 'vlastní animaci'],
  pismo: '#ffffff',      // slovo v režimu difference: bílá obrátí barvy pod sebou úplně
  text: '#ffffff',
  vizual: 'fraktal',     // pozadí: fraktal, mrizky, mycelium nebo zare
  rychlost: 1,
};
const PISMO = '"Helvetica Neue",Helvetica,Inter,Arial,sans-serif';

// pozadí: vizuál z aplikace. Slovo: každý sloupec má jinou výšku podle vlny.
const KOD = `uniform sampler2D uSlovo, uText, uPoz; uniform vec4 uR; uniform float t; uniform vec3 cP;
void main(){
  vec2 w = (gl_FragCoord.xy - uR.xy)/uR.zw; vec3 c = texture2D(uPoz, w).rgb;
  float v = .5 + .5*sin(w.x*5.2 - t*1.1 + .8*sin(t*.37)), h = mix(.14, .56, v*v*(3. - 2.*v)), stred = .625 + .03*sin(w.x*4. + t*.7);      // výška písmen a jejich houpání
  vec2 q = vec2((w.x - .05)/.90, (w.y - stred)/h + .5);
  q.x += .018*sin(q.y*5. + t*.9)*q.x*(1. - q.x)*4.;
  if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) c = abs(c - cP*textureGrad(uSlovo, q, dFdx(q), dFdy(q)).a);      // difference
  vec4 x = texture2D(uText, w); gl_FragColor = vec4(c*(1. - x.a) + x.rgb, 1.);
}`;

const platno = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; return t; };

export function plakat(E, qrTo) {
  const slovo = platno(1024, 512, x => {      // slovo vyplní celou plochu, výšku mu dá až shader
    x.font = '700 300px ' + PISMO; try { x.letterSpacing = '-10px'; } catch (e) {}
    const m = x.measureText(PLAKAT.slovo), l = m.actualBoundingBoxLeft, sw = l + m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, sh = a + m.actualBoundingBoxDescent;
    x.scale(1020 / sw, 508 / sh); x.fillText(PLAKAT.slovo, l + 2 * sw / 1020, a + 2 * sh / 508); });
  const text = platno(1152, 2048, x => { x.scale(2, 2); try { x.letterSpacing = '-1px'; } catch (e) {}
    qrTo(x, 28, 780, 216, 3);
    x.fillStyle = PLAKAT.text; try { x.letterSpacing = '-1px'; } catch (e) {} x.font = '700 40px ' + PISMO; const k = Math.min(40, 40 * 284 / Math.max(...PLAKAT.dole.map(r => x.measureText(r).width))); x.font = `700 ${k}px ` + PISMO; PLAKAT.dole.forEach((r, i) => x.fillText(r, 262, 994 + (i + 1 - PLAKAT.dole.length) * k * 1.08)); });
  const cP = [1, 3, 5].map(i => parseInt(PLAKAT.pismo.slice(i, i + 2), 16) / 255), m = E.material(KOD, ['uPoz', 'uSlovo', 'uText', 'uR', 't', 'cP']);
  const S = E.make(450, 800), v = Forms.preset(PLAKAT.vizual), cs = Forms.colors(v); let posl = 0;
  // zivot = posune pozadí o kousek dál, kresli = nakreslí celý plakát
  return { zivot: t => { E.step(S, v, t, Math.min(.14, Math.max(.004, t - posl))); posl = t; }, kresli: (uR, t) => E.kresli(E.nastav(m, { uPoz: S.rt2.texture, uSlovo: slovo, uText: text, uR, t: t * PLAKAT.rychlost, cP })), svetlo: [0, 1, 2].map(i => Math.pow((cs[0][i] + cs[1][i] + cs[2][i] + cs[3][i]) / 4, 2) * .64) };
}

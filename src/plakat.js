// ---------------------------------------------------------------------------
// PLAKÁT na první obrazovce: nápis, vizuál na pozadí a QR kód.
// Texty, barva a vizuál se mění tady.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import * as Forms from './nastaveni.js';

export const PLAKAT = {
  slovo: 'Animuj',
  dole: ['Naskenuj a vytvoř', 'vlastní vizuál'],
  difference: true,      // true = slovo obrací barvy pod sebou, false = čistě bílé slovo
  text: '#ffffff',
  vizual: 'fraktal',     // pozadí: fraktal, mrizky, mycelium nebo zare
};
const PISMO = '"Helvetica Neue",Helvetica,Inter,Arial,sans-serif';

// vizuál z aplikace, u nápisů jemně ztmavený, aby se dobře četly; přes něj texty a QR kód
const KOD = `uniform sampler2D uText, uSlovo, uPoz; uniform vec4 uR; uniform float uDif;
void main(){
  vec2 w = (gl_FragCoord.xy - uR.xy)/uR.zw; vec3 c = texture2D(uPoz, w).rgb;
  c *= 1. - .45*(1. - uDif)*smoothstep(.70, .96, w.y) - .40*smoothstep(.26, .04, w.y);
  float a = texture2D(uSlovo, w).a; c = mix(c, mix(vec3(1.), 1. - c, uDif), a);
  vec4 x = texture2D(uText, w); gl_FragColor = vec4(c*(1. - x.a) + x.rgb, 1.);
}`;

const platno = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; return t; };

export function plakat(E, qrTo) {
  // plakát má 576 × 1024 jednotek, okraj 28
  const radek = (x, r, vel, sirka, mezera) => { x.font = `700 ${vel}px ` + PISMO; try { x.letterSpacing = mezera * vel + 'px'; } catch (e) {} const m = x.measureText(r), k = vel * sirka / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight); x.font = `700 ${k}px ` + PISMO; try { x.letterSpacing = mezera * k + 'px'; } catch (e) {} return x.measureText(r); };
  const slovo = platno(1152, 2048, x => { x.scale(2, 2); const m = radek(x, PLAKAT.slovo, 100, 520, -.045); x.fillText(PLAKAT.slovo, 28 + m.actualBoundingBoxLeft, 30 + m.actualBoundingBoxAscent); });
  const text = platno(1152, 2048, x => { x.scale(2, 2); qrTo(x, 28, 780, 216, 3); x.fillStyle = PLAKAT.text;
    radek(x, PLAKAT.dole[0], 34, 278, -.025); const v = parseFloat(x.font.match(/([\d.]+)px/)[1]) * 1.1; PLAKAT.dole.forEach((r, i) => x.fillText(r, 264, 992 + (i + 1 - PLAKAT.dole.length) * v)); });
  const m = E.material(KOD, ['uPoz', 'uSlovo', 'uText', 'uR', 'uDif']), S = E.make(450, 800), v = Forms.preset(PLAKAT.vizual), cs = Forms.colors(v); let posl = 0;
  // zivot = posune pozadí o kousek dál, kresli = nakreslí celý plakát
  return { zivot: t => { E.step(S, v, t, Math.min(.14, Math.max(.004, t - posl))); posl = t; }, kresli: uR => E.kresli(E.nastav(m, { uPoz: S.rt2.texture, uSlovo: slovo, uText: text, uR, uDif: PLAKAT.difference ? 1 : 0 })), svetlo: [0, 1, 2].map(i => Math.pow((cs[0][i] + cs[1][i] + cs[2][i] + cs[3][i]) / 4, 2) * .64) };
}

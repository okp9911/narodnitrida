// ---------------------------------------------------------------------------
// PLAKÁT na první obrazovce: vizuál přes celou plochu, malý text v rozích a QR kód.
// Texty, barva a vizuál se mění tady.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import * as Forms from './nastaveni.js';
import { nactiPisma } from './pisma/pisma.js';

export const PLAKAT = {
  nadpis: 'Animuj',
  text: ['Naskenuj a vytvoř', 'vlastní vizuál'],
  barva: '#ffffff',
  vizual: 'fraktal',     // pozadí: fraktal, mrizky, mycelium nebo zare
};

// vizuál z aplikace, jen nahoře pod textem o trochu tmavší, a jemné zrno; přes něj texty a QR kód
const KOD = `uniform sampler2D uText, uPoz; uniform vec4 uR; uniform float t;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main(){
  vec2 w = (gl_FragCoord.xy - uR.xy)/uR.zw; vec3 c = texture2D(uPoz, w).rgb;
  c *= 1. - .45*smoothstep(.84, .97, w.y);
  c += (h(gl_FragCoord.xy + floor(t*12.)) - .5)*.08;
  vec4 x = texture2D(uText, w); gl_FragColor = vec4(c*(1. - x.a) + x.rgb, 1.);
}`;

export function plakat(E, qrTo) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), text = new THREE.CanvasTexture(c); c.width = 1152; c.height = 2048; text.colorSpace = THREE.NoColorSpace; text.premultiplyAlpha = true;
  const mezera = m => { try { x.letterSpacing = m + 'px'; } catch (e) {} };
  function kresliText() {      // plakát má 576 × 1024 jednotek, okraj 32
    x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 576, 1024); const O = 32;
    qrTo(x, O, 1024 - O - 176, 176, 3); x.fillStyle = PLAKAT.barva;
    x.textAlign = 'left'; x.font = '700 62px "Plakat Nadpis",Helvetica,Arial,sans-serif'; mezera(-2.6); x.fillText(PLAKAT.nadpis, O - 1, O + 45);
    x.textAlign = 'right'; x.font = '500 23px "Plakat Text",Helvetica,Arial,sans-serif'; mezera(0); PLAKAT.text.forEach((r, i) => x.fillText(r, 576 - O, O + 18 + i * 27));
    text.needsUpdate = true;
  }
  kresliText(); nactiPisma().then(kresliText);      // po načtení písem se nakreslí znovu
  const m = E.material(KOD, ['uPoz', 'uText', 'uR', 't']), S = E.make(540, 960), v = Forms.preset(PLAKAT.vizual), cs = Forms.colors(v); let posl = 0;
  // zivot = posune pozadí o kousek dál, kresli = nakreslí celý plakát
  return { zivot: t => { E.step(S, v, t, Math.min(.14, Math.max(.004, t - posl))); posl = t; }, kresli: (uR, t) => E.kresli(E.nastav(m, { uPoz: S.rt2.texture, uText: text, uR, t: t % 100 })), svetlo: [0, 1, 2].map(i => Math.pow((cs[0][i] + cs[1][i] + cs[2][i] + cs[3][i]) / 4, 2) * .64) };
}

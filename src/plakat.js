// ---------------------------------------------------------------------------
// PLAKÁT na první obrazovce: nápis, vizuál na pozadí a QR kód.
// Texty, barva a vizuál se mění tady.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import * as Forms from './nastaveni.js';

export const PLAKAT = {
  slovo: ['AN', 'IM', 'UJ'],      // řádky pod sebou
  dole: ['Naskenuj a vytvoř', 'vlastní vizuál'],
  barvy: ['#08080c', '#1f3dff'],      // fraktál: tmavá a barevná
  seda: [.66, .46],      // slovo obrací jas pod sebou: šedá na tmavém, šedá na barvě
  text: '#ffffff',
  vizual: 'fraktal',     // pozadí: fraktal, mrizky, mycelium nebo zare
};
const PISMO = '"Helvetica Neue",Helvetica,Inter,Arial,sans-serif';

// vizuál z aplikace, u nápisů jemně ztmavený, aby se dobře četly; přes něj texty a QR kód
const KOD = `uniform sampler2D uText, uSlovo, uPoz; uniform vec4 uR; uniform vec3 cA, cB; uniform vec2 uSeda;
void main(){
  vec2 w = (gl_FragCoord.xy - uR.xy)/uR.zw; vec3 c = texture2D(uPoz, w).rgb;
  float j = smoothstep(.06, .52, dot(c, vec3(.45, .35, .20)));
  c = mix(cA, cB, j)*(1. - .40*smoothstep(.26, .04, w.y));
  c = mix(c, vec3(mix(uSeda.x, uSeda.y, j)), texture2D(uSlovo, w).a);      // difference jen v jasu, slovo zůstává šedé
  vec4 x = texture2D(uText, w); gl_FragColor = vec4(c*(1. - x.a) + x.rgb, 1.);
}`;

const platno = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; return t; };

export function plakat(E, qrTo) {
  // plakát má 576 × 1024 jednotek, okraj 28
  const radek = (x, r, vel, sirka, mezera) => { x.font = `700 ${vel}px ` + PISMO; try { x.letterSpacing = mezera * vel + 'px'; } catch (e) {} const m = x.measureText(r), k = vel * sirka / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight); x.font = `700 ${k}px ` + PISMO; try { x.letterSpacing = mezera * k + 'px'; } catch (e) {} return x.measureText(r); };
  // velká písmena pod sebou: každý řádek vyplní celou šířku a dohromady vyplní plochu nad QR kódem
  const slovo = platno(1152, 2048, x => { x.scale(2, 2); const X = 28, Y = 28, W = 520, H = 726, mezera = 14;
    const radky = PLAKAT.slovo.map(r => { x.font = '700 400px ' + PISMO; try { x.letterSpacing = '-14px'; } catch (e) {} const m = x.measureText(r), l = m.actualBoundingBoxLeft, w = l + m.actualBoundingBoxRight, a = x.measureText('I').actualBoundingBoxAscent; return { r, l, w, a, h: a * W / w }; });
    const k = (H - mezera * (radky.length - 1)) / radky.reduce((s, q) => s + q.h, 0); let y = Y;
    for (const q of radky) { const h = q.h * k; x.save(); x.translate(X, y); x.scale(W / q.w, h / q.a); x.fillText(q.r, q.l, q.a); x.restore(); y += h + mezera; } });
  const text = platno(1152, 2048, x => { x.scale(2, 2); qrTo(x, 28, 780, 216, 3); x.fillStyle = PLAKAT.text;
    radek(x, PLAKAT.dole[0], 34, 278, -.025); const v = parseFloat(x.font.match(/([\d.]+)px/)[1]) * 1.1; PLAKAT.dole.forEach((r, i) => x.fillText(r, 264, 992 + (i + 1 - PLAKAT.dole.length) * v)); });
  const m = E.material(KOD, ['uPoz', 'uSlovo', 'uText', 'uR', 'cA', 'cB', 'uSeda']), S = E.make(450, 800), v = Forms.preset(PLAKAT.vizual), [cA, cB] = PLAKAT.barvy.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)); let posl = 0;
  // zivot = posune pozadí o kousek dál, kresli = nakreslí celý plakát
  return { zivot: t => { E.step(S, v, t, Math.min(.14, Math.max(.004, t - posl))); posl = t; }, kresli: uR => E.kresli(E.nastav(m, { uPoz: S.rt2.texture, uSlovo: slovo, uText: text, uR, cA, cB, uSeda: PLAKAT.seda })), svetlo: [0, 1, 2].map(i => Math.pow((cA[i] + cB[i]) / 2, 2) * .9) };
}

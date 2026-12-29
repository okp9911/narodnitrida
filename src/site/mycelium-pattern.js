// GENERATIVE MYCELIUM PATTERN: přepis sítě uzel po uzlu, názvy uzlů jsou původní.
// V obraze nejsou barvy, ale polohy bodů. Smyčka polohy posouvá a body tím srůstají do vláken.
const RENDER1 = `uniform float tz, F, z0, z1; void main(){ vec2 p = texture2D(A, g).rg; p += vec2(snoise(vec3(p*9.*F, tz)), snoise(vec3(p*9.*F + 7., tz)))*.010;            // noise6
  float n7 = .482 + .5*snoise(vec3(p*1.3 + z0*5., tz)); vec3 col = .544 + .93*vn3(vec3(n7*1.1 + z1*4., p*.35)); float n5 = .658 + .5*snoise(vec3(p*3. + 5., tz)); col = clamp(col, 0., 1.);     // noise7, noise8, noise5
  gl_Position = vec4((p - vec2(.44, .46))*vec2(4.3, 3.5), 0., 1.); gl_PointSize = vel; col = pow(col, vec3(1.6)); vB = vec4((col + .06)*.115/poc*(.5 + clamp(n5, 0., 1.)), 1.); }`;
import { TEMPO } from '../nastaveni.js';
export function mycelium(T, c, cas, dt, uder) {
  const t = cas * .25, D = Math.min(2, dt * 60) * TEMPO, z = c.z, velky = T.w > 450;
  const start = T.run('pozice', 'start', { tz: t * .2, seed: z[0] * 20 });                                 // ramp1, flip1, reorder1, noise1–3
  const noise4 = T.run('noise', 'noise4', { seed: 4 + z[1] * 30, period: (.34 - .20 * c.shape) / c.freq, harmon: 1 + 2 * c.shape, amp: .5, offset: .5, tz: t * .5, mono: 0, coord: 0 });
  const displace1 = T.run('posun', 'displace1', { w: [.034 * D * (.4 + 1.6 * c.warp), .022 * D * (.4 + 1.6 * c.warp)], stred: .5 }, T.rt('feedback1'), noise4);                 // 0.005
  const comp1 = T.run('comp', 'comp1', { op: 3, opacity: 1, t: [0, 0] }, start, displace1), slope1 = T.run('sklon', 'slope1', { strength: 8, krok: 5 }, comp1), blur1 = T.run('rozmaz', 'blur1', { px: [30, 30] }, slope1);
  const displace2 = T.run('posun', 'displace2', { w: [.2 * (.3 + c.warp) * D, .2 * (.3 + c.warp) * D], stred: 0 }, displace1, blur1);          // 0.2
  const end = T.run('over', 'end', { opacity: Math.pow(.95, dt * 60) }, displace2, start);                   // level1: opacity 0.95
  const render1 = T.body('render1', RENDER1, { tz: t, F: c.freq, z0: z[2], z1: z[3] }, velky ? 380 : 230, velky ? 680 : 410, false, end);
  const slope2 = T.run('sklon', 'slope2', { strength: 2, krok: 2 }, T.rt('feedback2')), blur2 = T.run('rozmaz', 'blur2', { px: [30, 30] }, slope2), displace3 = T.run('posun', 'displace3', { w: [-.01 * D, -.01 * D], stred: 0 }, T.rt('feedback2'), blur2);
  const comp2 = T.run('stopa', 'comp2', { opacity: Math.pow(.60 + .38 * c.soft + .02 * uder, dt * 60) }, render1, displace3);       // 0.995
  T.swap('end', 'feedback1'); T.swap('comp2', 'feedback2'); return T.run('krize', 'zar', { sila: .012, prahK: 1.2 }, comp2);
}

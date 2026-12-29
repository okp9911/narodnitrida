// PIXELSORT GRIDS: přepis sítě PPPANIK_FOREVER_2026_ProjectFile_03 uzel po uzlu, názvy uzlů jsou původní.
// Pruhy v originálu kreslil zvuk (audiospect1), tady je kreslí šum.
import { TEMPO } from '../nastaveni.js';
export function pixelsortGrids(T, c, cas, dt, uder) {
  const t = cas * .35, F = c.freq, z = c.z, D = Math.min(2, dt * 60) * TEMPO, takt = Math.floor(cas * .5), snare = takt % 2;
  const noise1 = T.run('noise', 'noise1', { seed: 2795 + z[0] * 90 + takt, period: .10 / F, harmon: 1, exp_: 0, amp: .5, offset: .5, tz: t * .3, mono: 1, coord: 0, osy: [1, 0] });
  const noise2 = T.run('noise', 'noise2', { seed: 6459 + z[1] * 90 + takt, period: .16 / F, harmon: 1, exp_: 0, amp: .5, offset: .5, tz: t * .3, mono: 1, coord: 0, osy: [0, 1] });
  const comp1 = T.run('comp', 'comp1', { op: 0, opacity: 1, t: [0, 0] }, noise1, noise2), switch4 = takt % 3 === 0 ? noise1 : takt % 3 === 1 ? noise2 : comp1;
  const mrizka = T.run('mrizka', 'comp2', { n: snare ? 4 : 12 - Math.floor(6 * c.shape), tz: cas * .4 });               // noise3 4×4, noise4 12×12
  const remap1 = T.run('remap', 'remap1', {}, switch4, mrizka), tima1 = T.run('drz', 'tima1', { n: [12, 20], tz: cas * .8, podil: .45 }, remap1, T.rt('tex3d1'));
  const noise7 = T.run('noise', 'noise7', { seed: 2858 + z[2] * 90, period: .25 / F, harmon: 1, amp: 1.59, offset: .037, tz: t, mono: 1, coord: 0, mode: 1, osy: snare ? [0, 1] : [1, 0] }, tima1);           // noise7 a noise8
  const thresh5 = T.run('prah', 'thresh5', { threshold: 1, soften: 0 }, noise7);
  const k = .12 + .5 * c.warp, displace1 = T.run('posun', 'displace1', { w: [k, 0], stred: 0 }, thresh5, thresh5), displace2 = T.run('posun', 'displace2', { w: [0, k], stred: 0 }, thresh5, thresh5), comp3 = T.run('comp', 'comp3', { op: 0, opacity: 1, t: [0, 0] }, displace1, displace2);
  const diff1 = T.run('comp', 'comp5', { op: 2, opacity: 1, t: [0, 0] }, comp3, thresh5), transform = T.run('comp', 'transform2', { op: 0, opacity: 1, t: [0, (snare ? 1 : -1) * t * .5] }, diff1, thresh5), thresh7 = T.run('prah', 'thresh7', { threshold: .658, soften: 0 }, transform);
  const osa = c.shape < .5 ? [0, .010 + .05 * c.warp] : [.010 + .05 * c.warp, 0], pixelsort = T.run('jiskry', 'pppixelsort', { osa: osa.map(x => x * D), opacity: Math.pow(.90 + .08 * c.soft, dt * 60), tz: cas }, thresh7, T.rt('feedback1'));        // posun 0.01, opacity 0.95
  const comp6 = T.run('comp', 'comp6', { op: 0, opacity: .55 + uder, t: [0, 0] }, pixelsort, thresh7);
  const barva = T.run('noise', 'barva', { seed: 11 + z[3] * 40, period: .9, harmon: 0, amp: .35, offset: .3, tz: t * .5, mono: 0, coord: 0, mode: 1 }, comp6);
  const noise10 = T.run('noise', 'noise10', { seed: 4596 + z[4] * 90, period: 4, kor: 5, harmon: 0, amp: 1.55, offset: .35, tz: t * .3, mono: 0, coord: 1 }, null, barva);
  const thresh8 = T.run('prah', 'thresh8', { threshold: .298, soften: .25 }, pixelsort), comp4 = T.run('comp', 'comp4', { op: 1, opacity: 1, t: [0, 0] }, noise10, thresh8), noise12 = T.run('random', 'noise12', { amp: .05, tz: cas }, comp4);
  const klid = T.run('over', 'klid', { opacity: 1 - Math.exp(-dt * 3.5) }, noise12, T.rt('klid1'));      // místo střihu se obrazy prolnou
  T.swap('tima1', 'tex3d1'); T.swap('pppixelsort', 'feedback1'); T.swap('klid', 'klid1'); return T.rt('klid1');
}

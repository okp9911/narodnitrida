// GLOWING GRADIENT: přepis sítě PPPANIK-FILES-2021-005 uzel po uzlu, názvy uzlů jsou původní.
export function glowingGradient(T, c, cas, dt, uder) {
  const t = cas / 3.5, F = c.freq, z = c.z;                                                              // absTime / 3.5
  const noise3noise4 = T.run('noise', 'noise3noise4', { seed: 1 + z[0] * 40, period: .62 / F, harmon: 0, exp_: 0, amp: .5, offset: .5, tz: t * .6, mono: 1, coord: 0, osy: [1 + 2 * c.shape, 1 - .7 * c.shape] });       // exponent 0: ostré skvrny
  const noise3noise3 = T.run('noise', 'noise3noise3', { seed: 1 + z[1] * 40, period: 1.4 / F, harmon: 1, exp_: 1.89, amp: .5, offset: .5, tz: t * .6, mono: 1, coord: 0 });
  const noise3noise5 = T.run('noise', 'noise3noise5', { seed: 1828 + z[2] * 90, period: 2, kor: 2.4, harmon: 0, exp_: .85, amp: .36, offset: .5, tz: t, mono: 0, coord: 1 }, null, noise3noise3);
  const blur1 = T.run('rozmaz', 'blur1', { px: [90, 90] }, noise3noise4);
  const displace1 = T.run('posun', 'displace1', { w: [.02 + .35 * c.warp, .02 + .35 * c.warp], stred: .5 }, noise3noise5, blur1);
  const edge1 = T.run('hrana', 'edge1', { strength: 1, krok: 14 }, noise3noise4);
  const blur3 = T.run('rozmaz', 'blur3', { px: [190, 190] }, T.run('rozmaz', 'blur3a', { px: [190, 190] }, edge1));                    // preshrink 6, size 32
  const comp2 = T.run('zakryt', 'comp2', { sila: 1.7 }, displace1, blur3);
  const edge2 = T.run('hrana', 'edge2', { strength: 1, krok: 3 }, noise3noise4), blur4 = T.run('rozmaz', 'blur4', { px: [32, 32] }, edge2);
  const blur2 = T.run('rozmaz', 'blur2', { px: [18 + 40 * c.soft, 18 + 40 * c.soft] }, T.rt('feedback1')), comp3 = T.run('stopa', 'comp3', { opacity: Math.pow(.97, dt * 60) }, blur4, blur2);       // opacity 0.97
  const comp4 = T.run('comp', 'comp4', { op: 0, opacity: 1, t: [0, 0] }, comp3, comp2);
  const noise3 = T.run('noise', 'noise3', { seed: 509 + z[3] * 90, period: 5, kor: 3.6, harmon: 1, exp_: .87, amp: .75, offset: .45, tz: t, mono: 0, coord: 1 }, null, comp4);
  const comp1 = T.run('comp', 'comp1', { op: 0, opacity: 1, t: [0, 0] }, comp4, noise3);
  const edge3 = T.run('hrana', 'edge3', { strength: 1.37, krok: 1.5 }, comp1), blur5 = T.run('rozmaz', 'blur5', { px: [28, 28] }, edge3), comp7 = T.run('zakryt', 'comp7', { sila: 1.2 }, comp1, blur5);
  const level2 = T.run('urovne', 'level2', { black: .04, brightness: 1.28 + .6 * uder, gamma: 1.67, invert: 0 }, comp7), noise4 = T.run('random', 'noise4', { amp: .07, tz: cas }, level2);
  T.swap('comp3', 'feedback1'); return T.run('tonuj', 'ven', {}, noise4);
}

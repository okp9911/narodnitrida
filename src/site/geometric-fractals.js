// GEOMETRIC FRACTALS: přepis sítě PPPANIK-TOUCHDESIGNER-TUTORIAL-2026-004 uzel po uzlu.
// Názvy uzlů jsou původní. Číslo v poznámce = hodnota v původním souboru, posuvník ji násobí nebo posouvá.
export function geometricFractals(T, c, cas, dt, uder) {
  const speed = cas * .25;                                                                              // speed1: 0.25
  const noise1 = T.run('noise', 'noise1', { seed: 3044 + c.z[0] * 500, period: 1.6 / c.freq, harmon: 0, amp: .5, offset: .5, tz: speed, mono: 1, coord: 0, kor: 1, mode: 0 });   // period 2
  const crop = .40 + .42 * c.shape, tile1 = T.run('tile', 'tile1', { crop: [crop, crop + .10 * c.z[1]], rep: [2, 2] }, T.rt('feedback1'));                                    // crop 0.55, reflect x, y
  const transform1 = T.run('zvetsi', 'transform1', { s: [1 + .35 * uder, 1 + .35 * uder] }, tile1);        // sx, sy = kick, snare
  const fb_end = T.run('comp', 'fb_end', { op: 0, opacity: .99, t: [.5 * c.warp * c.warp + .1 * c.z[2], speed] }, noise1, transform1);                                          // difference, opacity 0.99, ty = speed
  const noise2 = T.run('noise', 'noise2', { seed: 4968 + c.z[3] * 90, period: 5, harmon: 0, amp: .5, offset: .422, tz: 0, mono: 1, coord: 1, kor: 9, mode: 0 }, null, fb_end);
  const noise3 = T.run('noise', 'noise3', { seed: 3230 + c.z[4] * 90, period: 9, harmon: 0, amp: .82, offset: .6, tz: speed, mono: 0, coord: 1, kor: 12, mode: 0 }, null, fb_end);
  const comp2 = T.run('comp', 'comp2', { op: 1, opacity: 1, t: [0, 0] }, noise3, noise2);
  const noise4 = T.run('noise', 'noise4', { seed: 5031, period: 4, harmon: 0, amp: .5, offset: 0, tz: speed, mono: 1, coord: 0, kor: 1, mode: 0 });
  const circle1 = T.run('kruh', 'circle1', { r: [1920, 1270], soft: 500 }, noise4);
  const lumablur1 = T.run('lumablur', 'lumablur1', { cerna: 200 * c.soft, bila: 1 }, comp2, circle1);      // blackwidth 100
  const bloom1 = T.run('bloom', 'bloom1', { prah: -.02, sila: .5 }, lumablur1);
  const level2 = T.run('level', 'level2', { cerna: .1 }, bloom1);
  T.swap('fb_end', 'feedback1'); return level2;
}

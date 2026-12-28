// Společný začátek všech vizuálů: hodnoty posuvníků a pomocné funkce.
//   uFreq Frekvence, uWarp Deformace, uSoft Měkkost, uShape Tvar, uRot Natočení
//   uT čas, uDr posun pohybem, sa a sb = náhodná čísla varianty, c0–c4 paleta
uniform vec2 uRes, uC; uniform float uT, uFreq, uWarp, uSoft, uRot, uMir, uBeat, uWave, uDrip, uSwirl, uShk, uPh, uShape; uniform vec2 uDr; uniform vec4 sa, sb; uniform vec3 c0, c1, c2, c3, c4;
mat2 r2(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float h1(float x){ x = fract(x*.1031); x *= x + 33.33; return fract(x*(x + x)); }
float h2(vec2 p){ vec3 q = fract(p.xyx*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
// plynulý šum 0–1: snoise() je z knihovny webgl-noise
float vn(vec2 p){ return clamp(.5 + .46*snoise(vec3(p*.62, 3.7)), 0., 1.); }
vec2 dom(vec2 p){ if (uMir > .5) p.x = abs(p.x); p -= uC; float r = length(p), e = r - uPh*2.4; p -= p/(r + .05)*.20*uShk*(1. - uPh)*exp(-e*e*26.); p = r2(uRot + uSwirl*exp(-r*1.7))*p/uBeat;
  p.x += uWave*sin(p.y*4. + uT*2.6); p.y += uWave*.6*sin(p.x*5. - uT*2.1); p.y += uDrip*(vn(vec2(p.x*6. + 3., uT*.2)) - .2); return p; }
float bw(float k){ return max(0., 1. - abs(uShape*4. - k)); }          // váha k-tého stavu posuvníku Tvar
float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
vec3 band(float t){ t = clamp(t, 0., .9999)*3.; float f = fract(t), w = .015 + .485*uSoft; f = smoothstep(.5 - w, .5 + w, f); return t < 1. ? mix(c1, c2, f) : t < 2. ? mix(c2, c3, f) : mix(c3, c4, f); }
vec3 cyc(float t){ return band(abs(fract(t)*2. - 1.)); }
// vír bez zdrojů a propadů: rychlost, která obraz míchá, ale nestlačuje
vec2 curl(vec2 p, float t){ const float e = .04; return vec2(snoise(vec3(p.x, p.y + e, t)) - snoise(vec3(p.x, p.y - e, t)), snoise(vec3(p.x - e, p.y, t)) - snoise(vec3(p.x + e, p.y, t)))/(2.*e); }
#ifdef VERTEX
// bod kresby -> místo na obrazovce (opak funkce dom)
vec4 ven(vec2 q, float lichy){ q.x += uWave*sin(q.y*4. + uT*2.6); q.y += uWave*.6*sin(q.x*5. - uT*2.1); q.y -= uDrip*.5*(vn(vec2(q.x*6. + 3., uT*.2)) - .2); float r = length(q), e = r - uPh*2.4; q = r2(-uRot - uSwirl*exp(-r*1.7))*q*uBeat; q += q/(r + .05)*.16*uShk*(1. - uPh)*exp(-e*e*26.); q += uC; if (uMir > .5) q.x = lichy*abs(q.x); return vec4(q/vec2(.5625, 1.), 0., 1.); }
#else
vec2 uvp(){ return (gl_FragCoord.xy/uRes - .5)*vec2(1.125, 2.); }
#endif
#define PX (2./uRes.y)


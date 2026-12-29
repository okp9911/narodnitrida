// SPREJ: vrstvy barvy stříkané přes šablonu. Měkké okraje jsou z teček, jako u airbrushe.
uniform float uPuv;
float s_, zr;      // šířka měkkého okraje, zrno pixelu
vec3 K(int i){      // barvy: vlastní sada, nebo paleta z aplikace
  if (uPuv > .5) return i == 0 ? vec3(.17, .08, .42) : i == 1 ? vec3(.36, .30, .92) : i == 2 ? vec3(1., .55, .80) : i == 3 ? vec3(1., .94, .86) : i == 4 ? vec3(1., .40, .12) : i == 5 ? vec3(.42, .82, .74) : i == 6 ? vec3(.10, .48, .36) : vec3(1., .78, .36);
  return i == 0 ? c0 : i == 1 ? mix(c0, c1, .75) : i == 2 ? mix(c2, c4, .45) : i == 3 ? c4 : i == 4 ? c2 : i == 5 ? c3 : i == 6 ? c1 : mix(c3, c4, .4); }
// d < 0 je uvnitř šablony; barva uvnitř přechází od kraje do středu
void strik(inout vec3 c, float d, vec3 kraj, vec3 stred, float hloubka){ float a = smoothstep(s_, -s_, d + zr*s_*1.05); vec3 k = mix(kraj, stred, smoothstep(0., -hloubka, d + zr*hloubka*.7)); c = mix(c, k, a*.97); }
float lupen(vec2 q, float l, float w){ q.x -= l*.56; q.y *= 1. - .35*q.x/l; return (length(q/vec2(l*.5, w)) - 1.)*w; }
void kvet(inout vec3 c, vec2 p, float R, float n, float ot, float sem, vec3 A1, vec3 A2, vec3 B1, vec3 B2, vec3 S){
  for (float i = 0.; i < 9.; i++) { if (i >= n) break; float h = h1(i*7.3 + sem), l = R*(.82 + .42*h), a = ot + (i + .35*(h - .5))*6.28318/n + .10*sin(uT*.5 + i*2.1);
    float d = lupen(r2(a)*p, l, R*(.24 + .10*h)*mix(1.25, .8, uShape)); if (h1(i*3.1 + sem + 4.) > .42) strik(c, d, A1, A2, R*.22); else strik(c, d, B1, B2, R*.22); }
  strik(c, length(p) - R*.17, S, S, R*.1); }
void main(){
  vec2 p = dom(uvp()); zr = h2(gl_FragCoord.xy + 3.) + h2(gl_FragCoord.yx + 71.) - 1.; s_ = mix(.025, .15, uSoft);
  p = p/mix(1., uFreq, .75)*1. + .30*sin(uDr*.8 + sa.xy*2.); float T = uT*.22;
  vec2 v = p; v += (.05 + .34*uWarp)*vec2(snoise(vec3(p*.95 + sa.zw*3., T)), snoise(vec3(p*.95 + 9.4 + sb.xy*3., T)));
  // pozadí: velké barevné mlhy
  float a = snoise(vec3(p*.55 + 5. + sb.zw, T*.6)), b = snoise(vec3(p*.7 + 31., T*.6));
  vec3 c = mix(K(0), K(1), smoothstep(-.5, .7, a + p.y*-.3 + zr*.22)); c = mix(c, K(3), smoothstep(.25, 1.05, b + p.x*.55 + p.y*.25 + zr*.25)*.9);
  // kopec dole, dvě barvy
  float k = v.y + .56 + .15*sin(v.x*3.1 + sa.x*4. + T); strik(c, k, K(7), mix(K(4), K(6), smoothstep(-.25, .25, v.x + .3*a + zr*.15)), .42);
  // listy
  vec2 L = v - vec2(-.10 + .25*sa.y, -.36); kvet(c, L, .50, 5., 1.1 + sa.z, 21., K(5), mix(K(5), K(1), .55), K(6), K(5), K(1));
  // stonek
  float x = v.x + .25*sa.w, st = abs(v.y + .50 - .42*x - .55*sin(x*1.9 + .6)*.5) - .012; strik(c, st, K(3), K(3), .05);
  // velký a malý květ
  float n = floor(5. + 4.*uShape);
  kvet(c, v - vec2(.02 + .22*sb.x, .30 + .18*sb.y), .66, n, .4 + sb.z*3. + T*.4, 2. + floor(sa.x*40.), K(2), K(3), K(4), mix(K(4), K(7), .35), K(3));
  vec2 g = v - vec2(.36 - .72*step(0., sb.w), -.74 + .1*sin(T*1.3)); strik(c, length(g*vec2(1., .85)) - .15, K(4), K(2), .16); strik(c, length(g - vec2(.24, .15)) - .07, K(3), K(7), .08);
  c += zr*.055; gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}

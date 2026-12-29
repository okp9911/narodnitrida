// ---------------------------------------------------------------------------
// KORIDOR stanice Národní třída v three.js. Model je z Blenderu, světlo je
// zapečené v barvách vrcholů. Materiály a odrazy počítá shader níže.
// Rozměry (v metrech) odečtené z fotografie, bod z = 0 je místo fotografa.
// ---------------------------------------------------------------------------
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import glb from '../blender/koridor.glb.gz';

const GX = 3.16, YB = .58, SH = 1.875, SW = 1.055, DIV = .07, FW = 2.24, Z0 = 16, Z1 = -48, OA = -30.2, OB = -34.6;
// rámy v pořadí, jak je člověk míjí: strana (-1 levá, 1 pravá) a bližší hrana
const FR = [[-1, -3.37], [-1, -10.15], [1, -13.5], [-1, -17.2], [1, -20.0], [1, -26.6]];
const COLS = 4, ROWS = 3;
const S = []; FR.forEach(([side, z], k) => { for (let j = 0; j < 2; j++) S.push({ n: k * 2 + j + 1, side, frame: k, x: side * GX, z: z - FW / 2 + (j ? -1 : 1) * (SW + DIV) / 2 }); });

const R = 5.15, YC = 4.78 - R;       // oblouk klenby, pro odrazy v podlaze a skle

export { GX, YB, SH, SW, OA, OB, COLS, ROWS, S };
// čísla materiálů pro shader, názvy jsou z Blenderu
const MAT = { podlaha: 0, stena: 1, rimsa: 2, klenba: 3, cerna: 4, nerez: 5, zarivka: 6, podhled: 7, obrazovka: 8, cedule: 10, plast: 11, pruchod: 12, vlak_bila: 13, strop: 14, vlak_cervena: 15, vlak_okno: 16, spara: 17 };

// Načte model a spojí všechny díly do jednoho objektu, aby se kreslil najednou
export async function loadKoridor(uniforms) {
  const buf = await new Response(new Blob([glb]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const gltf = await new GLTFLoader().parseAsync(buf, ''), dily = []; gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o => { if (!o.isMesh) return;
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), n = g.attributes.position.count, C = g.attributes.color, U = g.attributes.uv, obr = /^Obrazovka_(\d+)/.exec(o.name), q = obr ? obr[1] - 1 : 0;
    const b = new Float32Array(n * 2), l = new Float32Array(n * 3), m = new Float32Array(n).fill(MAT[o.material.name]);
    for (let i = 0; i < n; i++) { let u = U ? U.getX(i) : 0, w = U ? 1 - U.getY(i) : 0; if (obr) { u = (q % COLS + u) / COLS; w = ((q / COLS | 0) + w) / ROWS; } b[i * 2] = u; b[i * 2 + 1] = w;
      if (obr) l[i * 3] = q;      // číslo pole místo světla, obrazovka svítí sama
      else if (C) { l[i * 3] = C.getX(i) * 4; l[i * 3 + 1] = C.getY(i) * 4; l[i * 3 + 2] = C.getZ(i) * 4; } }
    const d = new THREE.BufferGeometry(); d.setIndex(g.index); d.setAttribute('position', g.attributes.position); d.setAttribute('normal', g.attributes.normal);
    d.setAttribute('b', new THREE.BufferAttribute(b, 2)); d.setAttribute('l', new THREE.BufferAttribute(l, 3)); d.setAttribute('m', new THREE.BufferAttribute(m, 1)); dily.push(d); });
  const mesh = new THREE.Mesh(mergeGeometries(dily), new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms, side: THREE.DoubleSide })); mesh.frustumCulled = false;
  // nejdřív jen hloubka: drahý shader se pak počítá jen pro to, co je opravdu vidět
  const hloubka = new THREE.Mesh(mesh.geometry, new THREE.ShaderMaterial({ vertexShader: 'invariant gl_Position; void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(0.); }', side: THREE.DoubleSide, colorWrite: false }));
  hloubka.frustumCulled = false; hloubka.renderOrder = -1; mesh.add(hloubka); return mesh;
}

const VS = `attribute vec2 b; attribute float m; attribute vec3 l;
varying vec3 P; varying vec3 Nn; varying vec2 U; varying float K; varying vec3 Lt; invariant gl_Position;
void main(){ P = position; Nn = normal; U = b; K = m; Lt = l; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`;

const F = n => n.toFixed(3);
const FS = `varying vec3 P; varying vec3 Nn; varying vec2 U; varying float K; varying vec3 Lt;
uniform vec3 uE; uniform sampler2D uAt, uSg, uPl; uniform vec3 uC[12]; uniform float uLit,uExpo; uniform int uPap;
const float OA=${F(OA)}, OB=${F(OB)}; const float GX = ${F(GX)}, FW = ${F(FW)}, R = ${F(R)}, YC = ${F(YC)};
float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float ln(float x,float w,float aa){ float d=abs(fract(x+.5)-.5); return (1.-smoothstep(w,w+aa,d))*(1.-smoothstep(.12,.6,aa)); }     // thin line at whole numbers
vec3 fr(int k){ ${FR.map(([s, z], i) => `if(k==${i}) return vec3(${F(s)},${F(z)},0.);`).join(' ')} return vec3(0.); }
float tubes(float z){ return smoothstep(.0,.03,abs(fract((13.9-z)/1.65+.0455)-.0)-.09)*step(z,13.9); }
// how much a black frame hides the light around it
float hide(vec3 p,float side){ float o=1.; for(int k=0;k<6;k++){ vec3 f=fr(k); if(f.x*side<0.) continue; float d=max(max(p.z-f.y,f.y-FW-p.z),0.); o*=1.-.72*exp(-d*2.6)*smoothstep(2.75,2.2,p.y); } return o; }
vec3 lines(vec3 p,vec3 n){ float e=0.; for(int i=0;i<2;i++){ float s=i==0?-1.:1.; vec2 v=vec2(s*3.3-p.x,2.74-p.y); float r=length(v); e+=max(dot(n.xy,v)/r,0.)/(r+.32); } return vec3(.98,1.,.95)*e*uLit; }
vec3 screens(vec3 p,vec3 n){ vec3 L=vec3(0.); for(int i=0;i<12;i++){ if(uC[i].r+uC[i].g+uC[i].b<.0001) continue; int k=i/2; vec3 f=fr(k); float z=f.y-FW*.5+((i-2*k)==0?.5625:-.5625); vec3 v=vec3(f.x*GX,1.43,z)-p; float r=dot(v,v); vec3 q=v/sqrt(r+.01); float em=max(f.x*q.x,0.); L+=uC[i]*(max(dot(n,q),0.)*(em*1.3+.03)/(r+.5)); } return L; }
vec3 vaultC(vec3 p,float aa){ float e=3.22-abs(p.x); vec3 c=vec3(.265,.190,.128)+vec3(1.45,.86,.50)*exp(-e*3.4)+vec3(.26,.155,.085)*exp(-e*1.1);
  c*=uLit; float j=max(ln((p.z+6.8)/1.65,.0035,aa/1.65),.35*exp(-pow((abs(p.x)-1.)/.008,2.))); return c*(1.-.75*j); }
vec3 cornC(vec3 p,float aa){ float t=(p.y-2.77)/.86; vec3 c=mix(vec3(.33,.275,.20),vec3(.255,.20,.14),t)*uLit; c*=1.-.6*ln((p.z+4.36)/3.3,.0018,aa/3.3)-.12*ln((p.z+6.)/3.3,.0015,aa/3.3); return c; }
vec3 wallA(vec3 p,float aa){ float z=(p.z+8.6)/1.55; vec3 al=vec3(.60,.275,.006); al=mix(al,vec3(.78,.55,.012),ln(z,.016,aa/1.55)); return al*(1.-.55*(ln(z+.021,.0025,aa/1.55)+ln(z-.021,.0025,aa/1.55))); }
vec3 wallC(vec3 p,vec3 n,float aa){ float z=(p.z+8.6)/1.55; vec3 al=mix(vec3(.60,.275,.006),vec3(.30,.115,.003),smoothstep(1.7,2.55,p.y)); float sm=ln(z,.016,aa/1.55);
  al=mix(al,vec3(.76,.52,.010),sm); al*=1.-.5*(ln(z+.021,.0025,aa/1.65)+ln(z-.021,.0025,aa/1.65));
  vec3 L=lines(p,n)*1.0+vec3(.42,.39,.34)*uLit; L*=hide(p,p.x)*(.72+.28*smoothstep(.3,.9,p.y)); return al*L; }
vec3 floorA(vec3 p,float aa){ float row=floor(p.z/.66), w=.36+.16*h(vec2(row,3.)), x=p.x/w+h(vec2(row,7.))*3.; float id=h(vec2(floor(x),row));
  float f=smoothstep(.03,.004,aa); float sp=mix(.5,n2(p.xz*95.)*.6+n2(p.xz*210.)*.4,f); vec3 al=mix(vec3(.128,.112,.090),vec3(.165,.147,.120),id)*(.62+.76*sp); al+=vec3(.16)*smoothstep(.72,.88,sp)*f; al*=.9+.2*n2(p.xz*2.3);
  al*=1.-.55*max(ln(p.z/.66,.002,aa/.66),ln(x,.0025,aa*.35/w));
  if(abs(p.x)>3.4) al=mix(al,vec3(.75,.72,.62),smoothstep(.07,.06,abs(abs(p.x)-6.95))); return al; }
vec3 passC(vec3 p,float u){ float k=.5+.5*smoothstep(3.4,6.4,abs(p.x)); if(u>1.5){ float t=smoothstep(.10,.05,abs(abs(p.x)-6.75)); return vec3(.20,.17,.14)+vec3(2.4,2.5,2.3)*t*tubes(p.z); } if(u>.5) return vec3(.46,.40,.32)*k; return mix(vec3(.02),vec3(.56,.26,.006),step(.34,p.y))*(1.-.5*ln((abs(p.x)-3.42)/.93,.004,.004))*1.15*k; }
vec3 trainC(vec3 p,float s){ float u=p.z*s, c=mod(u,4.8)-2.4, dr=abs(c); vec3 body=mix(vec3(.55,.56,.56),vec3(.42,.02,.02),step(p.y,.62)); body=mix(body,vec3(.42,.02,.02),step(2.28,p.y)*step(p.y,2.5));
  float door=step(dr,.66); body=mix(body,vec3(.62,.63,.62),door*step(p.y,2.2)); float gap=max(smoothstep(.02,.008,abs(dr-.66)),smoothstep(.016,.006,abs(c)))*step(p.y,2.2); body*=1.-.85*gap;
  vec2 w=door>.5?vec2(abs(dr-.33)-.22,abs(p.y-1.55)-.42):vec2(abs(dr-1.53)-.62,abs(p.y-1.58)-.40); float win=smoothstep(.012,-.012,max(w.x,w.y)); vec3 L=body*(.85+.35*smoothstep(0.,2.4,p.y)); L=mix(L,vec3(1.25,1.12,.86)*(.62+.38*smoothstep(1.1,2.,p.y)),win); L*=1.-.8*smoothstep(.12,.0,p.y); return L*uLit; }
vec3 endC(vec3 p){ return vec3(.52,.25,.006)*(.55+.6*smoothstep(0.,2.5,p.y))*uLit*(1.-.7*smoothstep(2.7,2.9,p.y)); }
// what a ray sees in the corridor: one bounce, for the polished floor, enamel and glass
vec3 trace(vec3 o,vec3 d,float ro){ vec3 c=vec3(0.); float t=1e3; float s=d.x<0.?-1.:1.; float ax=max(abs(d.x),1e-4);
  float tg=(GX-o.x*s)/ax; bool done=false;
  if(tg>.02){ vec3 q=o+d*tg; if(q.y>0.&&q.y<2.53) for(int k=0;k<6;k++){ vec3 f=fr(k); if(f.x*s<0.) continue; float u=(f.y-q.z)/FW; if(u>0.&&u<1.){ done=true; t=tg; c=vec3(.004); float a=(f.y-FW*.5-q.z); float j=a<0.?0.:1.; float lu=(a-(j<.5?-.5625:.5625))/${F(SW)}+.5; float v=(q.y-${F(YB)})/${F(SH)};
      if(lu>0.&&lu<1.&&v>0.&&v<1.){ if(s>0.) lu=1.-lu; float n=float(k)*2.+j; float cc=mod(n,4.), rr=floor(n/4.); vec2 e=vec2(.02); vec2 uv=clamp(vec2(lu,v),e,1.-e); c+=texture2D(uAt,vec2((cc+uv.x)/4.,(rr+uv.y)/3.),ro*5.).rgb; } } } }
  if(!done){ float tw=(3.58-o.x*s)/ax; vec3 q=o+d*tw; if(d.y<-.0001&&-o.y/d.y<tw&&o.y>.01){ t=-o.y/d.y; c=vec3(.10,.09,.08)*uLit; }
    else if(q.y<2.72){ t=tw; c=(q.z<OA&&q.z>OB)?vec3(.20,.17,.13):q.y<.36?vec3(.01):wallC(q,vec3(-s,0.,0.),.02+ro*.3); }
    else { vec2 A=vec2(o.x,o.y-YC),D=d.xy; float a=dot(D,D),b=dot(A,D),cc=dot(A,A)-R*R; float tv=(-b+sqrt(max(b*b-a*cc,0.)))/max(a,1e-5); vec3 r=o+d*tv; if(r.y>3.6){ t=tv; c=vaultC(r,.03+ro*.3); } else { t=(3.1-o.x*s)/ax; r=o+d*t; c=cornC(r,.03+ro*.3); } } }
  if(abs(d.z)>1e-4){ t=min(t,60.); float te=((d.z<0.?${F(Z1)}:${F(Z0)})-o.z)/d.z; if(te<t){ t=te; c=endC(o+d*te); } }
  float zz=o.z+d.z*t; c*=smoothstep(-46.,-36.,zz)*smoothstep(14.,4.5,zz);
  for(int i=0;i<2;i++){ vec2 L=vec2(i==0?-3.32:3.32,2.75)-o.xy; float dl=max(length(d.xy),1e-4); vec2 e=d.xy/dl; float al=dot(L,e); if(al<0.||al/dl>t+.6) continue; float w=.030+ro*al*.55; float ds=abs(L.x*e.y-L.y*e.x); float z=o.z+d.z*al/dl; c+=vec3(1.,1.03,.98)*(3.2*.03/w)*exp(-ds*ds/(w*w))*mix(tubes(z),.9,clamp(ro*2.,0.,1.))*uLit; }
  return c; }
// the model ends at the sign: behind it the corridor sinks into the dark
float dusk(float z){ return smoothstep(-46.,-36.,z)*smoothstep(14.,4.5,z); }
vec3 film(vec3 c){ c*=1.12; c=c*(1.+c*.18)/(1.+c*.62); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
void main(){ vec3 V=P-uE; float dist=length(V); V/=dist; vec3 N=normalize(Nn); int m=int(K+.5); vec3 c=vec3(0.); float aa=fwidth(P.z)*1.2; float fre=pow(1.-max(dot(-V,N),0.),5.);
  vec3 L=Lt*uExpo;
  if(m==0){ aa=fwidth(P.z); vec3 al=floorA(P,aa)*vec3(1.,1.02,1.07); c=al*(L*1.15+screens(P,N)*7.); vec3 r=reflect(V,N); if(abs(P.x)>(P.z<OA&&P.z>OB?3.4:3.6)){ float tt=(7.72-abs(P.x))/max(abs(r.x),.01); vec3 hq=P+r*tt; if(r.x*P.x>0.&&hq.y<3.) c+=trainC(hq,sign(P.x))*(.04+.25*fre); } else { vec3 od=vec3(0.); for(int i=0;i<uPap;i++){ vec2 j=i==0?vec2(-.030,-.052):i==1?vec2(.030,.052):i==2?vec2(-.052,.018):vec2(.052,-.018); od+=min(trace(P+vec3(0.,.012,0.),reflect(V,normalize(N+vec3(j.x,0.,j.y))),.75),vec3(1.2)); } c+=od/float(uPap)*(.045+.38*fre); } }      // matný odraz: průměr čtyř paprsků, bez zrna

  else if(m==1){ c=wallA(P,aa)*(L*.80+screens(P,N)*3.); c+=trace(P+N*.02,reflect(V,N),.05)*(.03+.42*fre); }
  else if(m==2){ c=vec3(.43,.385,.32)*(1.-.6*ln((P.z+4.36)/3.3,.0018,aa/3.3)-.14*ln((P.z+6.)/3.3,.0015,aa/3.3))*(L*vec3(1.38,1.42,1.50)+screens(P,N)*3.); }
  else if(m==3){ float j=max(ln((P.z+6.8)/1.65,.0035,aa/1.65),.35*exp(-pow((abs(P.x)-1.)/.008,2.))); c=vec3(.42,.37,.31)*(1.-.78*j)*(L*vec3(1.48,1.54,1.66)+screens(P,N)*3.); if(fre>.012) c+=trace(P+N*.03,reflect(V,N),.12)*.30*(fre-.012); }
  else if(m==4){ c=vec3(.005,.0055,.007)*L+trace(P+N*.03,reflect(V,N),.10)*(.012+.16*fre)+.05*screens(P,N); }
  else if(m==5){ c=trace(P+N*.02,reflect(V,N),.12+min(length(fwidth(N))*.8,.7))*.55+.10*L+.25*screens(P,N); }
  else if(m==6) c=vec3(3.4,3.6,3.4)*uLit;
  else if(m==7) c=vec3(.75,.77,.72)*L*.8;
  else if(m==8){ vec2 pole=vec2(4.,3.), bu=vec2(mod(floor(Lt.x+.5),4.),floor(floor(Lt.x+.5)/4.)); vec2 q=U*pole-bu, gx=dFdx(U), gy=dFdy(U); c=bu==vec2(0.)?textureGrad(uPl,clamp(q,.002,.998),gx*pole,gy*pole).rgb:textureGrad(uAt,clamp(q,.004,.996)/pole+bu/pole,gx,gy).rgb; c=pow(c,vec3(1.75))*1.55; c+=trace(P+N*.02,reflect(V,N),0.)*(.05+.6*fre)*(bu==vec2(0.)?.4:1.); }
  else if(m==10) c=pow(texture2D(uSg,U).rgb,vec3(2.2))*1.25;
  else if(m==16) c=vec3(1.25,1.12,.86)*(.55+.35*smoothstep(1.1,2.,P.y))+.10*fre;
  else { vec3 al=m==11?vec3(.55,.52,.47):m==12?(P.y<.34?vec3(.02):vec3(.56,.26,.006)):m==13?vec3(.60,.61,.61):m==14?vec3(.45,.40,.33):m==15?vec3(.42,.02,.02):vec3(.02); c=al*L; if(m==13||m==15) c+=.06*fre; }
  c=mix(c,vec3(.36,.24,.12)*uLit,1.-exp(-max(dist-12.,0.)*.0045));
  c*=dusk(P.z); c=film(c); c+=(h(gl_FragCoord.xy)-.5)*.012; gl_FragColor=vec4(c,1.); }`;

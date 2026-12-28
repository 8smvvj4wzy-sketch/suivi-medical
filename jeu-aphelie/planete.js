/* Aphélie — planètes : relief procédural, maillage adaptatif (du globe entier jusqu'au mètre), atmosphère, océans. */
/* Écran logique : tourné d'un quart de tour quand l'appareil refuse de passer en paysage */
let TOUR = false; const LW = () => TOUR ? innerHeight : innerWidth, LH = () => TOUR ? innerWidth : innerHeight, PX = e => TOUR ? e.clientY : e.clientX, PY = e => TOUR ? innerWidth - e.clientX : e.clientY, RL = el => { const r = el.getBoundingClientRect(); return TOUR ? { left: r.top, right: r.bottom, top: innerWidth - r.right, bottom: innerWidth - r.left, width: r.height, height: r.width } : r; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const V3 = THREE.Vector3, QT = THREE.Quaternion, hex = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
function alea(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h3 = (a, b, c) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 0x85ebca6b); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const dirLL = (la, lo) => { la *= RAD; lo *= RAD; return new V3(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)); };

/* Bruit de Perlin 3D */
const PERM = (() => { const r = alea(1846), p = new Uint8Array(512), q = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = r() * (i + 1) | 0;[q[i], q[j]] = [q[j], q[i]]; } for (let i = 0; i < 512; i++) p[i] = q[i & 255]; return p; })();
const GX = new Float32Array(256), GY = new Float32Array(256), GZ = new Float32Array(256); { const r = alea(7); for (let i = 0; i < 256; i++) { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z); GX[i] = Math.cos(a) * s; GY[i] = Math.sin(a) * s; GZ[i] = z; } }
function perlin(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const a = X & 255, b = Y & 255, c = Z & 255, u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), w = z * z * z * (z * (z * 6 - 15) + 10);
  const A = PERM[a] + b, B = PERM[a + 1] + b, A0 = PERM[A] + c, A1 = PERM[A + 1] + c, B0 = PERM[B] + c, B1 = PERM[B + 1] + c; let i;
  i = PERM[A0]; const n0 = GX[i] * x + GY[i] * y + GZ[i] * z; i = PERM[B0]; const n1 = GX[i] * (x - 1) + GY[i] * y + GZ[i] * z; i = PERM[A1]; const n2 = GX[i] * x + GY[i] * (y - 1) + GZ[i] * z; i = PERM[B1]; const n3 = GX[i] * (x - 1) + GY[i] * (y - 1) + GZ[i] * z;
  i = PERM[A0 + 1]; const n4 = GX[i] * x + GY[i] * y + GZ[i] * (z - 1); i = PERM[B0 + 1]; const n5 = GX[i] * (x - 1) + GY[i] * y + GZ[i] * (z - 1); i = PERM[A1 + 1]; const n6 = GX[i] * x + GY[i] * (y - 1) + GZ[i] * (z - 1); i = PERM[B1 + 1]; const n7 = GX[i] * (x - 1) + GY[i] * (y - 1) + GZ[i] * (z - 1);
  const p = n0 + u * (n1 - n0), q = n2 + u * (n3 - n2), r = n4 + u * (n5 - n4), s = n6 + u * (n7 - n6), e = p + v * (q - p), f = r + v * (s - r); return (e + w * (f - e)) * 1.6;
}
/* Cratères semés dans des cellules : profil de cuvette, rebord et pic central */
function crateres(x, y, z, f, R, dens, sd) {
  x *= f; y *= f; z *= f; const X = Math.floor(x - .5), Y = Math.floor(y - .5), Z = Math.floor(z - .5); let h = 0;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    const a = X + i, b = Y + j, c = Z + k, q = h3(a + sd, b, c); if (q > dens) continue; const s = q / dens, r = .12 + .33 * s * s, dx = a + .5 + (h3(a, b + sd, c) - .5) * .3 - x, dy = b + .5 + (h3(a, b, c + sd) - .5) * .3 - y, dz = c + .5 + (h3(a + 9, b + sd, c) - .5) * .3 - z, t = Math.sqrt(dx * dx + dy * dy + dz * dz) / r; if (t > 1.9) continue;
    h += cuvette(t, r / f * R, Math.min(.2 * 2 * r / f * R, 900 + .02 * r / f * R));
  } return h;
}
function cuvette(t, r, p) { const rb = p * .22 * Math.exp(-((t - 1) ** 2) * (t < 1 ? 60 : 9)); let h = t < 1 ? p * (sst(.5, 1, t) - 1) * .8 : 0; if (r > 9000 && t < .25) h += p * .35 * (1 - sst(0, .25, t)); return h + rb * (t > 1 ? 1 - sst(1.4, 1.9, t) : 1); }

/* Carte de relief de la Terre */
let TOPO = null; function chargerTopo(img) { const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, 2048, 1024).data; TOPO = new Float32Array(2048 * 1024); for (let i = 0; i < TOPO.length; i++) { const e = d[i * 4], w = d[i * 4 + 1]; TOPO[i] = w > 128 ? -1200 : 60 + 8700 * (e / 245) ** 1.25; } }
function topo(u, v) { u = u * 2048 - .5; v = clamp(v * 1024 - .5, 1, 1021); const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; const w = t => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6], A = w(a), B = w(b); let s = 0; for (let y = 0; y < 4; y++) { const l = clamp(j + y - 1, 0, 1023) * 2048; for (let x = 0; x < 4; x++) s += A[x] * B[y] * TOPO[l + ((i + x - 1) & 2047)]; } return s; }

/* Prépare les reliefs nommés d'un astre */
function preparer(b) {
  b.sd = b.graine || 0; b.of = [h3(b.sd, 1, 2) * 90, h3(b.sd, 5, 2) * 90, h3(b.sd, 1, 9) * 90]; b.niv = b.merNiv || 0;
  b.nom_ = (RELIEFS[b.id] || []).map(([la, lo, d, t, h, la2, lo2]) => { const p = dirLL(la, lo), o = { p, t, h, r: d * 500 / b.R }; if (t === 'k') { o.q = dirLL(la2, lo2); o.n = new V3().crossVectors(p, o.q).normalize(); o.c = p.clone().add(o.q).normalize(); o.l = p.angleTo(o.q) / 2 + o.r * 2; } else { o.c = p; o.l = o.r * (t === 'b' ? 1.4 : 1.9); } return o; });
  if (b.pal) b.palC = b.pal.map(hex);
}
/* Altitude (m) dans la direction unitaire (x,y,z), avec des détails jusqu'à « esp » mètres */
function haut(b, x, y, z, esp, liste) { return b.terre ? hautAvecVilles(x, y, z, esp, b) : relief(b, x, y, z, esp, liste); }
function relief(b, x, y, z, esp, liste) {
  const p = b.rel, R = b.R, [ox, oy, oz] = b.of; let h = 0;
  if (b.terre) {
    const la = Math.asin(clamp(y, -1, 1)), wx = perlin(x * 90, y * 90, z * 90) + .5 * perlin(x * 260, y * 260, z * 260) + .25 * perlin(x * 800, y * 800, z * 800), wy = perlin(x * 90 + 7, y * 90, z * 90) + .5 * perlin(x * 260 + 7, y * 260, z * 260) + .25 * perlin(x * 800 + 7, y * 800, z * 800);
    h = topo(Math.atan2(-z, x) / 6.283185307 + .5 + wx * .00035 / Math.max(.2, Math.cos(la)), .5 - la / Math.PI + wy * .0005); const k = h > 0 ? 40 + h * .38 : 25; let f = 420, a = k; for (let i = 0; i < 18 && R / f > esp * 1.5; i++) { const n = perlin(x * f + ox, y * f + oy, z * f + oz); h += a * (h > 900 ? .62 - Math.abs(n) * 1.7 : n); f *= 2.07; a *= .5; } return h;
  }
  if (p.c) { let f = p.irr ? .9 : 1.3, a = p.c * 1.4; for (let i = 0; i < 5; i++) { h += a * perlin(x * f + ox, y * f + oy, z * f + oz); f *= 2.1; a *= .52; } }
  if (b.mars) h += -3400 * sst(-.05, .32, y + .12 * perlin(x * 3 + 4, y * 3, z * 3)) + 1200 + 4200 * Math.exp(-((x + .28) ** 2 + (y) ** 2 * 1.6 + (z - .95) ** 2) / .28);
  if (p.m) {
    const lis = .25 + 1.1 * sst(-.35, .5, perlin(x * 2.7 + oy, y * 2.7 + oz, z * 2.7 + ox)); let f = Math.max(p.irr ? 2 : 14, R / 250000), a = p.m * lis, w = 1;
    for (let i = 0; i < 20 && R / f > esp * 1.5; i++) { const n = perlin(x * f + oy, y * f + ox, z * f + oz), r = 1 - Math.abs(n) * 2; h += a * (p.lisse ? n : i < 6 ? r * r * w * 1.3 - .45 : n * .8); w = clamp(r * 1.3, .2, 1); f *= 2.09; a *= i < 7 ? .5 : .53; }
  }
  if (p.d && esp < 600) { const n = perlin(x * R / 2600 + ox, y * R / 2600, z * R / 2600), m = sst(-.1, .4, perlin(x * R / 9e4, y * R / 9e4 + 5, z * R / 9e4)); h += p.d * 38 * (1 - Math.abs(n) * 2) * m; if (esp < 60) h += p.d * 1.3 * (1 - Math.abs(perlin(x * R / 70 + n * 2, y * R / 70, z * R / 70)) * 2) * m; }
  if (p.fis) { let f = 5; for (let i = 0; i < 6 && R / f > esp; i++) { const n = Math.abs(perlin(x * f + i * 9, y * f + ox, z * f + oy)); h += p.fis * (.5 ** (i * .6)) * (Math.exp(-n * n * 900) * -1 + Math.exp(-((n - .06) ** 2) * 1400) * .5); f *= 2.4; } }
  if (p.cr) { let f = Math.max(p.irr ? 2.2 : 7, R / (3.4e5 / (p.crMax || 1.2))); for (let i = 0; i < 11 && R / f > esp * 5; i++) { h += crateres(x, y, z, f, R, p.cr * (i < 2 ? .45 : .62), b.sd + i * 31) * (R / f < 60 ? .5 : 1); f *= 2.35; } }
  for (const o of liste || b.nom_) {
    if (o.t === 'k') { const lat = x * o.n.x + y * o.n.y + z * o.n.z, w = perlin(x * 26, y * 26, z * 26) * .5 + perlin(x * 70, y * 70, z * 70) * .3, dc = Math.acos(clamp(x * o.c.x + y * o.c.y + z * o.c.z, -1, 1)), bout = 1 - sst(o.l * .75, o.l, dc), d = Math.abs(lat / o.r + w * .7); if (bout > 0) h -= o.h * bout * (1 - sst(.45, 1.05, d)) * (.85 + .15 * sst(.2, .5, d)); continue; }
    const c = x * o.c.x + y * o.c.y + z * o.c.z; if (c < Math.cos(Math.min(3.1, o.l))) continue; const t = Math.acos(Math.min(1, c)) / o.r, w = t * (1 + .06 * perlin(x * 9 / o.r * .3, y * 9 / o.r * .3, z * 9 / o.r * .3));
    if (o.t === 'c') h += cuvette(w, o.r * R, o.h); else if (o.t === 'b') h -= o.h * (1 - sst(.55, 1.1, w)) - o.h * .12 * Math.exp(-((w - 1.1) ** 2) * 60); else { const s = Math.max(0, 1 - w); h += o.h * (w > .96 ? 0 : (s ** .8) * .92 + .08 * sst(0, .08, s)) - o.h * .13 * (1 - sst(.1, .13, w)); }
  } return h;
}
/* Couleur des mondes sans carte, d'après l'altitude, la pente et la latitude */
function teinte(b, h, pen, x, y, z, out) {
  const P = b.palC, n = perlin(x * 6 + 3, y * 6, z * 6) * .5 + perlin(x * 40, y * 40, z * 40) * .35 + perlin(x * 300, y * 300, z * 300) * .2, e = b.ech || 2500, t = clamp((h - b.niv) / e + .25 + n * .45, 0, 1) * (P.length - 1), i = Math.min(P.length - 2, t | 0), f = t - i; for (let k = 0; k < 3; k++) out[k] = lerp(P[i][k], P[i + 1][k], f);
  if (b.vegC && h > b.niv) { const v = sst(.02, .3, n + .35 - Math.abs(y) * .55 - (h - b.niv) / e * .8) * (1 - sst(.5, .9, pen)); for (let k = 0; k < 3; k++) out[k] = lerp(out[k], b.vegC[k] * (.8 + n * .5), v); }
  if (b.mer && h < b.niv + 25) for (let k = 0; k < 3; k++) out[k] = lerp(out[k], P[1][k] * 1.15, .6);
  if (b.neige != null) { const s = sst(b.neige, b.neige + .12, Math.abs(y) + n * .16 + Math.max(0, h - b.niv) / e * .22); for (let k = 0; k < 3; k++) out[k] = lerp(out[k], .9, s * (1 - .5 * sst(.7, 1.2, pen))); }
  if (pen > .5) { const s = sst(.5, 1, pen) * .55; for (let k = 0; k < 3; k++) out[k] *= 1 - s * .45; }
}

/* ---------- Code GPU commun ---------- */
const GL_BRUIT = `
uint hu(ivec3 p){uvec3 q=uvec3(p);uint h=q.x*374761393u+q.y*668265263u+q.z*1274126177u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
float hf(ivec3 p){return float(hu(p)&0xffffffu)/16777215.;}
float vn(vec3 p,int m){vec3 f=floor(p);ivec3 i=ivec3(f);f=p-f;f=f*f*(3.-2.*f);
#define Q(a,b,c) hf((i+ivec3(a,b,c))&m)
return mix(mix(mix(Q(0,0,0),Q(1,0,0),f.x),mix(Q(0,1,0),Q(1,1,0),f.x),f.y),mix(mix(Q(0,0,1),Q(1,0,1),f.x),mix(Q(0,1,1),Q(1,1,1),f.x),f.y),f.z);}
float n3(vec3 p){return vn(p,-1);}
vec3 gh(ivec3 p){uint h=hu(p);return vec3(float(h&1023u),float((h>>10)&1023u),float((h>>20)&1023u))/511.5-1.;}
vec4 cel(vec3 p,int m,out float id,out float f2){vec3 b=floor(p-.5);ivec3 i=ivec3(b),im=i;vec3 w=p-b,dv=vec3(0.);float f1=9.;f2=9.;for(int k=0;k<8;k++){ivec3 o=ivec3(k&1,(k>>1)&1,k>>2);vec3 v=w-vec3(o)-.5-gh((i+o)&m)*.27;float q=dot(v,v);if(q<f1){f2=f1;f1=q;dv=v;im=i+o;}else if(q<f2)f2=q;}f1=sqrt(f1);f2=sqrt(f2);id=hf((im&m)+77);return vec4(dv,f1);}
vec4 gd(vec3 p,int m){vec3 b=floor(p);ivec3 i=ivec3(b);vec3 w=p-b,u=w*w*w*(w*(w*6.-15.)+10.),d=30.*w*w*(w*(w-2.)+1.);
vec3 ga=gh(i&m),gb=gh((i+ivec3(1,0,0))&m),gc=gh((i+ivec3(0,1,0))&m),gD=gh((i+ivec3(1,1,0))&m),ge=gh((i+ivec3(0,0,1))&m),gf=gh((i+ivec3(1,0,1))&m),gg=gh((i+ivec3(0,1,1))&m),gH=gh((i+ivec3(1,1,1))&m);
float va=dot(ga,w),vb=dot(gb,w-vec3(1,0,0)),vc=dot(gc,w-vec3(0,1,0)),vd=dot(gD,w-vec3(1,1,0)),ve=dot(ge,w-vec3(0,0,1)),vf=dot(gf,w-vec3(1,0,1)),vg=dot(gg,w-vec3(0,1,1)),vh=dot(gH,w-vec3(1));
return vec4(va+u.x*(vb-va)+u.y*(vc-va)+u.z*(ve-va)+u.x*u.y*(va-vb-vc+vd)+u.y*u.z*(va-vc-ve+vg)+u.z*u.x*(va-vb-ve+vf)+(-va+vb+vc-vd+ve-vf-vg+vh)*u.x*u.y*u.z,
ga+u.x*(gb-ga)+u.y*(gc-ga)+u.z*(ge-ga)+u.x*u.y*(ga-gb-gc+gD)+u.y*u.z*(ga-gc-ge+gg)+u.z*u.x*(ga-gb-ge+gf)+(-ga+gb+gc-gD+ge-gf-gg+gH)*u.x*u.y*u.z+d*(vec3(vb,vc,ve)-va+u.yzx*(vec3(va-vb-vc+vd,va-vc-ve+vg,va-vb-ve+vf))+u.zxy*(vec3(va-vb-ve+vf,va-vb-vc+vd,va-vc-ve+vg))+u.yzx*u.zxy*(-va+vb+vc-vd+ve-vf-vg+vh)));}
float fb3(vec3 p){return n3(p)*.5+n3(p*2.03+3.1)*.26+n3(p*4.1+7.7)*.14+n3(p*8.3+1.3)*.07;}
`;
/* Diffusion atmosphérique : rayon de planète = 1, épaisseurs optiques à la Chapman */
const GL_ATM = `
uniform vec3 aBr,aMc,aSol;uniform float aBm,aH,aG,aGain,aTop,aOn;
float prof(float r,float mu){float x=r/aH,c=sqrt(1.5708*x),e=exp(-max(r-1.,-aH*2.)/aH);if(mu>=0.)return aH*e*c/((c-1.)*mu+1.);float s=sqrt(max(0.,1.-mu*mu)),r0=r*s;return aH*(2.*sqrt(1.5708*r0/aH)*exp(min(-(r0-1.)/aH,20.))-e*c/((c-1.)*-mu+1.));}
vec3 ext(){return aBr+vec3(aBm)*(1.1-aMc*.35);}
vec3 trSol(vec3 p){if(aOn<.5){return vec3(1.);}float r=length(p);return exp(-ext()*max(0.,prof(r,dot(p,aSol)/r)));}
vec4 air(vec3 o,vec3 d,float t0,float t1,int N,out vec3 tr){tr=vec3(1.);if(aOn<.5||t1<=t0)return vec4(0.);vec3 s=vec3(0.),sm=vec3(0.);float od=0.;vec3 b=ext();float n=float(N),L=t1-t0;
for(int i=0;i<N;i++){float a=float(i)/n,c=float(i+1)/n;a*=a;c*=c;float ds=(c-a)*L;vec3 p=o+d*(t0+(a+c)*.5*L);float r=length(p),k=exp(-max(r-1.,0.)/aH);od+=k*ds*.5;vec3 T=exp(-b*(od+max(0.,prof(r,dot(p,aSol)/r))));vec3 ms=exp(-b*od)*.045*smoothstep(-.25,.35,dot(p,aSol)/r);s+=(T+ms)*k*ds;od+=k*ds*.5;}
float m=dot(d,aSol),g=aG;vec3 pr=aBr*.0597*(1.+m*m),pm=aMc*aBm*.0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);tr=exp(-b*od);return vec4(s*(pr+pm)*aGain*20.,1.-dot(tr,vec3(.333)));}
vec2 sph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}`;
const GL_TON = `uniform float expo;vec3 ton(vec3 c){c*=expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const VS_DEB = '#include <common>\n#include <logdepthbuf_pars_vertex>\n', FS_DEB = '#include <common>\n#include <logdepthbuf_pars_fragment>\n';
const EXPO = { value: 1 }, TEMPS = { value: 0 };

const UOMB = { uSm: { value: null }, uSmM: { value: new THREE.Matrix4() }, uSmO: { value: 0 } };
const UVIL = Object.fromEntries(['uVc', 'uVx', 'uVz'].map(k => [k, { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }])); UVIL.uVb = { value: 3000 };
const VS_SOL = VS_DEB + `attribute float aA;varying vec3 vW,vD,vN,vL,vC;varying float vA;uniform vec3 uCtr,uOff;uniform mat3 uRot;
void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vD=uCtr+position;vL=uOff+position;vN=uRot*normal;vC=color;vA=aA;gl_Position=projectionMatrix*viewMatrix*w;
#include <logdepthbuf_vertex>
}`;
const FS_SOL = FS_DEB + GL_BRUIT + GL_ATM + GL_TON + `
varying vec3 vW,vD,vN,vL,vC;varying float vA;uniform vec3 uCam,uPole,uCol;uniform float uR,uTex,uNuit,uTerra,uMerT,uGaz,uLum,uT,uLave,uGraine;uniform sampler2D tMap,tNuit;uniform vec4 uOmb[12];uniform vec4 uAnn;uniform vec3 uB0,uB1,uB2;uniform mat3 uRot;uniform float uTorche;uniform vec4 uTy;uniform sampler2D uSm;uniform mat4 uSmM;uniform float uSmO;
float ombC(vec2 p,float z){vec4 v=texture2D(uSm,p);return step(z,dot(v,vec4(5.9371814e-8,1.5199184e-5,.0038909912,.99609375)));}
#ifdef TERRE
uniform vec4 uVc[12],uVx[12],uVz[12];uniform float uVb;
#endif
vec3 carte(sampler2D t,vec3 d){vec2 u=vec2(atan(-d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);vec2 a=dFdx(u),b=dFdy(u);if(abs(a.x)>.5)a.x-=sign(a.x);if(abs(b.x)>.5)b.x-=sign(b.x);vec3 c=textureGrad(t,u,a,b).rgb;return c*c;}
void main(){
#include <logdepthbuf_fragment>
vec3 d=normalize(vD),N=normalize(vN),up=normalize(uCam*uR+vW);float z=length(vW);vec3 V=vW/z;vec3 alb;float nuit=0.,eau=0.;vec3 em=vec3(0.);
if(uGaz>.5){float la=d.y;vec3 q=d;float w=fb3(vec3(d.x*7.,d.y*30.,d.z*7.)+uGraine+uT*.004);
 if(uTex>.5){float pr=smoothstep(uR*.9,uR*.04,z);vec3 e=normalize(cross(vec3(0,1,0),d)+1e-5);vec3 dd=d+e*(fb3(d*vec3(38.,120.,38.)+uT*.006)-.48)*.012+vec3(0.,(fb3(d*vec3(60.,60.,60.)-uT*.005)-.48)*.007,0.);alb=carte(tMap,normalize(mix(d,dd,.35+.65*pr)));float k=fb3(d*vec3(160.,420.,160.)+w*5.+uT*.01),k2=fb3(d*vec3(900.,2000.,900.)+k*6.);alb*=mix(1.,.72+.42*k+.28*k2,.25+.75*pr);}
 else{float b=la*9.+(w-.45)*2.2;float s1=.5+.5*sin(b*2.1+uGraine),s2=.5+.5*sin(b*5.3+uGraine*2.+w*3.);alb=mix(mix(uB0,uB1,s1),uB2,s2*.55);vec3 c0=normalize(vec3(cos(uGraine),-.35,sin(uGraine)));float g=length((d-c0)*vec3(1.,1.9,1.));alb=mix(alb,uB2*1.25,smoothstep(.22,.1,g+(w-.45)*.16)*.8);alb*=.75+.5*fb3(d*vec3(90.,260.,90.)+w*6.);alb*=alb;}
 N=up;}
else{
 float f1=smoothstep(60.,8.,z),f2=smoothstep(700.,90.,z),f3=smoothstep(9000.,1200.,z),f4=smoothstep(2.5e5,3e4,z);
 vec4 g1=f1>0.?gd(vL*4.,4095):vec4(0.),g1b=f1>0.?gd(vL.yzx*2.+7.3,2047):vec4(0.),g2=f2>0.?gd(vL.zxy*.5+3.7,511):vec4(0.),g3=f3>0.?gd(vL*.125,127):vec4(0.),g4=f3>0.?gd(vL.yzx*.03125+.4,31):vec4(0.);float a1=.5+g1.x*.35+g1b.x*.3,a2=.5+g2.x*.45+g1b.x*.15*f1,a3=.5+g3.x*.3+g4.x*.35,a4=n3(d*uR/420.),a5=n3(d*uR/5200.);
 float pen=1.-clamp(dot(N,up),0.,1.);
 float dt=1.+(a1-.5)*.5*f1+(a2-.5)*.45*f2+(a3-.5)*.42*f3+(a4-.5)*.4*f4+(a5-.5)*.3*smoothstep(2e6,2e5,z);
 alb=uTex>.5?carte(tMap,d):vC*vC;
 #ifdef TERRE
 float bas=smoothstep(6e5,6e4,z);float lat=abs(d.y);float ver=clamp((alb.g-max(alb.r*.86,alb.b))*22.,0.,1.);vec3 sec=alb*1.05;vec3 veg=mix(vec3(.03,.055,.014),vec3(.085,.105,.028),a4*.6+a3*.4);vec3 roc=mix(vec3(.14,.115,.09),vec3(.24,.21,.18),a3);
 vec3 loc=mix(sec,mix(alb,veg,.7),ver);loc=mix(loc,roc,smoothstep(.06,.2,pen));loc=mix(loc,vec3(.8,.84,.9),smoothstep(4300.,5200.,vA+(a4-.5)*900.+lat*3500.)*smoothstep(.3,.1,pen));loc=mix(vec3(.42,.36,.24),loc,smoothstep(3.,14.,vA+a2*4.));alb=mix(alb,loc,bas*.85);
 nuit=uNuit;
 #endif
 float enV=0.;
 #ifdef TERRE
 for(int i=0;i<12;i++){vec4 o=uVc[i];if(o.w<=0.)break;vec3 q=vW-o.xyz;float X=dot(q,uVx[i].xyz),Z=dot(q,uVz[i].xyz),r=length(vec2(X,Z))/o.w;if(r>1.02||abs(dot(q,up))>4000.)continue;float P=uVx[i].w,qc=uVz[i].w;vec2 c=vec2(X,Z)/P,k=floor(c),f=abs(fract(c)-.5)*P;float w=max(fwidth(X),fwidth(Z));float bord=P*.5-(r<qc?6.5:3.6);float rue=smoothstep(bord-w*.7,bord+w*.7,max(f.x,f.y));float fl=smoothstep(P*1.2,P*.25,w);
  float h1=hf(ivec3(k,3)),pc=hf(ivec3(floor(k*.5),9));vec3 as=vec3(.105,.088,.066)*(.8+.4*n3(vL*.7));vec3 toi=mix(vec3(.24,.22,.2),vec3(.5,.4,.3),h1)*(.75+.5*hf(ivec3(floor(c*2.),5)));vec3 jar=mix(vec3(.045,.075,.02),vec3(.1,.115,.04),a4);
  float mai=step(.62,hf(ivec3(floor(c*4.),7)));vec3 ext=mix(jar,vec3(.26,.15,.1),mai*(1.-r*.35));vec3 il=r<qc?mix(toi,jar,step(pc,.055)):ext;il=mix(mix(vec3(.17,.16,.14),mix(vec3(.12,.12,.08),jar,.6),step(qc,r)),il,fl);float loin=smoothstep(uVb*.75,uVb,z);vec3 pres=r<qc?as:mix(jar,as,rue);vec3 co=mix(pres,mix(il,as*1.3,rue*mix(.35,1.,fl)),loin);float ed=smoothstep(1.,.93,r+(a4-.5)*.05);alb=mix(alb,co,ed);enV=max(enV,ed*(1.-loin));
  float de=mix(1.,.28,smoothstep(qc*.6,1.,r));vec2 g=vec2(max(f.x,f.y)-P*.5,(fract(min(f.x,f.y)/22.)-.5)*22.);float pt=exp(-dot(g,g)*.035)*smoothstep(12.,3.,w);float moy=(.1+.09*rue)*(.45+1.1*n3(d*uR/420.));em+=vec3(1.,.6,.27)*de*ed*(mix(moy,pt*1.5+rue*.06,smoothstep(12.,3.,w))*mix(.35,1.,loin))*smoothstep(.06,-.1,dot(up,aSol))*(.6+.8*h1*fl);break;}
 #endif
 alb*=mix(dt,1.,enV*.75);
 float fz=smoothstep(60.,9.,z)*(1.-enV);vec3 mg=vec3(0.);
 if(fz>0.){float id,e2;float fy=smoothstep(16.,4.,z);
  vec4 g0=gd(vL*16.,16383);alb*=1.+(g0.x*.55*fy+g1b.x*.25)*fz;mg+=g0.yzw*.11*fy;
  if(uTy.z>0.){float w=dot(vL,vec3(7.854,3.1416,4.7124))+g2.x*5.+g3.x*6.;float am=uTy.z*smoothstep(-.2,.25,g3.x+.1);mg+=vec3(.75,.3,.45)*cos(w)*.42*am*fz;alb*=1.+sin(w)*.13*am*fz;}
  if(uTy.w>0.){for(int k=0;k<2;k++){float s=k==0?.25:1.;vec4 c=cel(vL*s,k==0?255:1023,id,e2);if(id<.55){float r=.16+.3*fract(id*17.3),q=c.w/r;float sl=smoothstep(0.,.8,q)*smoothstep(1.02,.86,q)*.8-smoothstep(.95,1.08,q)*smoothstep(1.5,1.08,q)*.45;mg+=c.xyz/max(c.w,.001)*sl*uTy.w*fz;alb*=1.-.14*smoothstep(1.,.3,q)*fz*uTy.w;}}}
  if(uTy.y>0.){vec4 c=cel(vL*.5+g1b.xyz*.1,511,id,e2);float q=e2-c.w,l=smoothstep(.09,.0,q);alb*=mix(1.,(.86+.28*id)*(1.-.62*l),min(1.,uTy.y)*fz);mg+=c.xyz/max(c.w,.001)*smoothstep(.2,.04,q)*.55*uTy.y*fz;mg+=(vec3(fract(id*5.),fract(id*9.),fract(id*13.))-.5)*.2*uTy.y*fz;}
  if(uTy.x>0.){for(int k=0;k<${matchMedia('(pointer:coarse)').matches ? 2 : 3};k++){float s=k==0?2.:k==1?6.:14.;float vis=k==0?fz:k==1?smoothstep(24.,8.,z):smoothstep(9.,3.,z);if(vis<=0.)continue;vec4 c=cel(vL*s,k==0?2047:k==1?6143:14335,id,e2);float de=uTy.x*(.16+.3*a2);if(id<de){float r=.17+.24*fract(id*91.7),q=c.w/r;float pi_=smoothstep(1.,.86,q);mg-=c.xyz/r*pi_*.85*vis;alb*=mix(1.,.62+.95*fract(id*37.1),pi_*vis);alb*=1.-.45*smoothstep(1.55,1.,q)*(1.-pi_)*vis;}}}
 }
 if(f3>0.){vec3 g=mg+(g1.yzw*.16+g1b.wyz*.2)*f1+g2.zwy*.2*f2+(g3.yzw*.13+g4.wyz*.1)*f3;g=uRot*g;N=normalize(N-(g-N*dot(g,N))*(uTex>.5?.75:.85));}
 if(uTerra>0.){float v=uTerra*smoothstep(.25,.7,uTerra+(a5-.5)*.5+(n3(d*9.)-.5)*.5-abs(d.y)*.5-max(vA-uMerT,0.)/9000.)*smoothstep(.3,.08,pen);alb=mix(alb,mix(vec3(.05,.1,.03),vec3(.13,.15,.05),a4)*dt,v*.85);alb=mix(alb,vec3(.8,.85,.9),smoothstep(.78,.86,abs(d.y)+(a5-.5)*.1)*uTerra);}
 if(uLave>0.){float l=abs(fb3(d*uR/9000.)-.47)*14.+abs(n3(d*uR/900.)-.5)*1.2;float k=smoothstep(.55,.0,l)*smoothstep(1400.,-300.,vA);em=vec3(3.2,.62,.08)*k*(.6+.6*n3(d*uR/300.+uT*.2))*uLave;alb*=.5+.5*smoothstep(0.,.8,l);}
}
vec3 P=uCam+vW/uR;float NL=dot(N,aSol),hs=dot(up,aSol);vec3 T=trSol(P);if(aBm>100.){float l=dot(T,vec3(.45,.4,.15));T=mix(T,l*vec3(1.25,.95,.62),.75);alb=mix(alb,vec3(dot(alb,vec3(.5,.35,.15)))*vec3(1.25,.95,.7),.7);}if(aOn<.5)T*=smoothstep(-.004,.004,hs+sqrt(max(0.,vA)/uR)*1.2);float som=1.;if(uSmO>0.){vec4 s4=uSmM*vec4(vW+up*.03,1.);vec3 s=s4.xyz/s4.w;vec2 bo=abs(s.xy-.5);if(max(bo.x,bo.y)<.5&&s.z<1.){float e=uSmO,q=0.;s.z-=.0012;vec2 tx=s.xy/e-.5,c0=floor(tx+.5),dd=tx-c0;for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++){vec2 o2=vec2(float(i),float(k));vec2 w=mix(.5*(.5+o2*dd)*(.5+o2*dd),.75-dd*dd,1.-abs(o2));q+=w.x*w.y*ombC((c0+o2+.5)*e,s.z);}som=mix(1.,q,smoothstep(.5,.42,max(bo.x,bo.y)));}}
for(int i=0;i<12;i++){vec4 o=uOmb[i];if(o.w<=0.)break;vec3 q=o.xyz-vW;float t=dot(q,aSol);if(t>-o.w){float g=length(q-aSol*t)/o.w;som*=1.-.8*smoothstep(1.15,.75,g)*smoothstep(-o.w,0.,t);}}
if(uAnn.x>0.){float t=-dot(P,uPole)/dot(aSol,uPole);if(t>0.){float r=length(P+aSol*t);float q=smoothstep(uAnn.x,uAnn.x*1.02,r)*smoothstep(uAnn.y*1.01,uAnn.y,r);som*=1.-q*.62*(uAnn.z>0.?(.55+.45*smoothstep(.35,.5,(r-uAnn.x)/(uAnn.y-uAnn.x))):.05);}}
vec3 cn=normalize(aBr+aMc*aBm*.6+1.);cn=mix(vec3(dot(cn,vec3(.36))),cn,.42);vec3 ciel=aOn>.5?cn*min(1.,.25+length(aBr)*.004+aBm*.02)*smoothstep(-.2,.35,hs)*.42:vec3(.012);
float dif=uGaz>.5?smoothstep(-.06,1.,hs)*.92:max(NL,0.)*mix(1.,clamp(NL*.3+.95,0.,1.),.3);
vec3 c=alb*(T*dif*som*uLum*2.15+ciel*uLum*1.5*(.75+.25*N.y));
if(uTorche>0.){float a=max(0.,dot(N,-V));c+=alb*a*uTorche*14./(1.+z*z*.012);}
#ifdef TERRE
if(nuit>0.){vec3 l=carte(tNuit,d);float k=smoothstep(.08,-.12,hs);l=min(max(l-.012,0.),vec3(.6));c+=l*vec3(1.5,1.05,.6)*k*2.6*smoothstep(8e3,1.6e5,z);}
#endif
c+=em;vec3 tr;vec2 h=sph(uCam,V,aTop);float t0=max(h.x,0.);vec4 a=air(uCam,V,t0,z/uR,uGaz>.5?6:9,tr);c=c*tr+a.rgb*uLum;gl_FragColor=vec4(ton(c),1.);}`;

const FS_MER = FS_DEB + GL_BRUIT + GL_ATM + GL_TON + `varying vec3 vW,vD,vN,vL,vC;varying float vA;uniform vec3 uCam,uMerC;uniform float uR,uT,uLum,uAlpha,uGel;uniform mat3 uRot;
void main(){
#include <logdepthbuf_fragment>
vec3 up=normalize(uCam*uR+vW),d=normalize(vD);float z=length(vW);vec3 V=vW/z;float f1=smoothstep(260.,20.,z),f2=smoothstep(4000.,300.,z),f3=smoothstep(9e4,8e3,z);
vec3 q=vL*.25+uT*.35,q2=vL*.0625-uT*.12;vec3 g=vec3(0.);
if(f2>0.)g+=(vec3(vn(q2,63),vn(q2+vec3(19.,3.,7.),63),vn(q2+vec3(5.,31.,11.),63))-.5)*.16*f2;if(f1>0.)g+=(vec3(vn(q,255),vn(q+vec3(9.,3.,27.),255),vn(q+vec3(5.,41.,11.),255))-.5)*.2*f1;
g+=(vec3(n3(d*uR/900.),n3(d*uR/900.+9.),n3(d*uR/900.+19.))-.5)*.05*f3;vec3 N=normalize(up+uRot*g);
float F=.02+.98*pow(1.-max(dot(N,-V),0.),5.);F*=smoothstep(3e7,1e6,z)*.6+.4;vec3 T=trSol(uCam+vW/uR);float hs=dot(up,aSol);
vec3 ciel=normalize(aBr+aMc*aBm*.6+1.)*smoothstep(-.18,.35,hs)*(aOn>.5?.75:.02);vec3 H=normalize(aSol-V);float ru=mix(260.,38.,smoothstep(2e3,2e6,z));
vec3 base=uMerC*(.8+.4*n3(d*14.));float gel=uGel>0.?smoothstep(uGel,uGel+.05,abs(d.y)+(fb3(d*30.)-.47)*.2):0.;base=mix(base,vec3(.55,.62,.68),gel);F*=1.-gel*.8;
vec3 c=base*(T*max(dot(N,aSol),0.)*2.6+ciel*.8)+F*ciel*1.1+T*pow(max(dot(N,H),0.),ru)*(ru*.012+.35)*(1.-gel);c*=uLum;
vec3 tr;vec2 h=sph(uCam,V,aTop);vec4 a=air(uCam,V,max(h.x,0.),z/uR,9,tr);c=c*tr+a.rgb*uLum;gl_FragColor=vec4(ton(c),mix(uAlpha,1.,smoothstep(3.,60.,z)));}`;

/* ---------- Maillage adaptatif ---------- */
const GN = innerWidth < 900 || matchMedia('(pointer:coarse)').matches ? 24 : 32, NS = GN + 1, IDX = (() => { const a = []; for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const k = j * NS + i; a.push(k, k + 1, k + NS, k + 1, k + NS + 1, k + NS); } const b = NS * NS; const bord = [i => i, i => i * NS + GN, i => GN * NS + GN - i, i => (GN - i) * NS]; bord.forEach((f, s) => { for (let i = 0; i < GN; i++) { const p = f(i), q = f(i + 1), r = b + s * NS + i; a.push(p, r, q, q, r, r + 1); } }); return new THREE.BufferAttribute(new Uint16Array(a), 1); })();
const FACES = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]];
function surCube(f, u, v, o) { const [n, a, b] = FACES[f]; u = Math.tan(u * .7853981634); v = Math.tan(v * .7853981634); const x = n[0] + a[0] * u + b[0] * v, y = n[1] + a[1] * u + b[1] * v, z = n[2] + a[2] * u + b[2] * v, l = 1 / Math.sqrt(x * x + y * y + z * z); return o.set(x * l, y * l, z * l); }
const VITESSE = { ms: 7, n: 0, attente: 0 };
class Globe {
  constructor(b, mat, plat) { this.b = b; this.mat = mat; this.plat = plat; this.vus = []; this.max = Math.max(1, Math.ceil(Math.log2(b.R * 1.6 / GN / (plat ? b.R * .00006 + 6 : 1.4)))); if (b.t === 'gaz') this.max = 8; this.rac = FACES.map((_, f) => this.noeud(f, -1, -1, 2, 0)); }
  noeud(f, u, v, s, n) { const c = surCube(f, u + s / 2, v + s / 2, new V3()), e = surCube(f, u, v, new V3()), e2 = surCube(f, u + s, v + s, new V3()); return { f, u, v, s, n, c, r: Math.max(c.distanceTo(e), c.distanceTo(e2)) * this.b.R, h: 0, m: null, e: null }; }
  batir(o) {
    const { b } = this, R = b.R, W = NS + 2, P = new Float64Array(W * W * 3), Hh = new Float32Array(W * W), D = new Float32Array(W * W * 3), d = new V3(), esp = o.r * 1.4 / GN, pl = this.plat, liste = pl ? null : b.nom_.filter(q => q.c.distanceTo(o.c) < 2 * Math.sin(Math.min(1.57, q.l / 2)) + o.r / R * 1.1), gaz = b.t === 'gaz';
    const niv = pl ? b.niv : 0, hc = pl || gaz ? niv : haut(b, o.c.x, o.c.y, o.c.z, esp, liste); o.h = hc; const cx = o.c.x * (R + hc), cy = o.c.y * (R + hc), cz = o.c.z * (R + hc); let mx = 0;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { surCube(o.f, o.u + (i - 1) / GN * o.s, o.v + (j - 1) / GN * o.s, d); const k = j * W + i, h = pl || gaz ? niv : haut(b, d.x, d.y, d.z, esp, liste), r = R + h; Hh[k] = h; P[k * 3] = d.x * r - cx; P[k * 3 + 1] = d.y * r - cy; P[k * 3 + 2] = d.z * r - cz; D[k * 3] = d.x; D[k * 3 + 1] = d.y; D[k * 3 + 2] = d.z; }
    const T = NS * NS + 4 * NS, p = new Float32Array(T * 3), n = new Float32Array(T * 3), c = new Float32Array(T * 3), a = new Float32Array(T), t = [1, 1, 1];
    for (let j = 0; j < NS; j++) for (let i = 0; i < NS; i++) {
      const k = (j + 1) * W + i + 1, q = j * NS + i, A = (k + 1) * 3, B = (k - 1) * 3, E = (k + W) * 3, F = (k - W) * 3; const ux = P[A] - P[B], uy = P[A + 1] - P[B + 1], uz = P[A + 2] - P[B + 2], vx = P[E] - P[F], vy = P[E + 1] - P[F + 1], vz = P[E + 2] - P[F + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
      for (let s = 0; s < 3; s++) p[q * 3 + s] = P[k * 3 + s]; n[q * 3] = nx; n[q * 3 + 1] = ny; n[q * 3 + 2] = nz; a[q] = Hh[k]; const x = D[k * 3], y = D[k * 3 + 1], z = D[k * 3 + 2]; if (b.palC && !pl) { const ca = Math.max(.05, nx * x + ny * y + nz * z); teinte(b, Hh[k], Math.sqrt(1 - Math.min(1, ca * ca)) / ca, x, y, z, t); } c[q * 3] = t[0]; c[q * 3 + 1] = t[1]; c[q * 3 + 2] = t[2]; mx = Math.max(mx, Math.hypot(p[q * 3], p[q * 3 + 1], p[q * 3 + 2]));
    }
    const jupe = o.r * .05 + 1, bd = [i => i, i => i * NS + GN, i => GN * NS + GN - i, i => (GN - i) * NS]; bd.forEach((f, s) => { for (let i = 0; i < NS; i++) { const q = f(i), r = NS * NS + s * NS + i; p[r * 3] = p[q * 3] - o.c.x * jupe; p[r * 3 + 1] = p[q * 3 + 1] - o.c.y * jupe; p[r * 3 + 2] = p[q * 3 + 2] - o.c.z * jupe; for (let w = 0; w < 3; w++) { n[r * 3 + w] = n[q * 3 + w]; c[r * 3 + w] = c[q * 3 + w]; } a[r] = a[q]; } });
    const g = new THREE.BufferGeometry(); g.setIndex(IDX); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 1)); g.boundingSphere = new THREE.Sphere(new V3(), mx + jupe);
    const m = new THREE.Mesh(g, this.mat), M = 1024, md = v => ((v % M) + M) % M; m.userData = { ctr: new V3(cx, cy, cz), off: new V3(md(cx), md(cy), md(cz)) }; m.visible = false; m.renderOrder = pl ? 2 : 1;
    m.onBeforeRender = (r, s, k, ge, mt) => { mt.uniforms.uCtr.value.copy(m.userData.ctr); mt.uniforms.uOff.value.copy(m.userData.off); mt.uniformsNeedUpdate = true; }; SC.add(m); o.m = m; VITESSE.n++;
  }
  jeter(o) { if (o.m) { SC.remove(o.m); o.m.geometry.dispose(); o.m = null; } if (o.e) { o.e.forEach(x => this.jeter(x)); o.e = null; } }
  detruire() { this.rac.forEach(o => this.jeter(o)); }
  /* cam : position de la caméra dans le repère tournant de l'astre ; rel : centre de l'astre vu de la caméra */
  maj(cam, rel, q, det) {
    for (const m of this.vus) m.visible = false; this.vus.length = 0; const R = this.b.R, D = cam.length(), hz = Math.acos(Math.min(1, R * .998 / D)) + (this.b.rel?.irr ? .6 : .06 + Math.sqrt(2 * 9000 / R)), cd = cam.clone().divideScalar(D), file = []; const p = new V3();
    const voir = o => { const m = o.m; m.visible = true; m.position.copy(m.userData.ctr).applyQuaternion(q).add(rel); m.quaternion.copy(q); this.vus.push(m); };
    const visite = o => {
      const an = Math.acos(clamp(cd.dot(o.c), -1, 1)); if (o.n > 0 && an > hz + o.r / R * 1.05) { if (o.e && an > hz + 1) { o.e.forEach(x => this.jeter(x)); o.e = null; } return true; }
      const d = Math.max(.1, p.copy(o.c).multiplyScalar(R + o.h).distanceTo(cam) - o.r * .75); if (!o.m) { file.push([d / o.r, o]); return false; }
      if (o.n < this.max && d < o.r * det) { o.e ||= [0, 1, 2, 3].map(k => this.noeud(o.f, o.u + (k & 1) * o.s / 2, o.v + (k >> 1) * o.s / 2, o.s / 2, o.n + 1)); const v0 = this.vus.length; let ok = true; for (const x of o.e) if (!visite(x)) ok = false; if (ok) return true; while (this.vus.length > v0) this.vus.pop().visible = false; voir(o); return true; }
      if (o.e && d > o.r * det * 1.6) { o.e.forEach(x => this.jeter(x)); o.e = null; } voir(o); return true;
    }; this.rac.forEach(visite); file.sort((a, b) => a[0] - b[0]); return file.map(x => [x[0], x[1], this]);
  }
}
const vide = (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; })();
const TEXS = {}, chTex = n => TEXS[n] ||= (() => { const t = new THREE.TextureLoader().load('tex/' + n + '.jpg'); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
/* Uniformes d'atmosphère partagés par le sol, la mer, le ciel et les nuages d'un astre */
function uAtm(b) { const a = b.atm || { H: 1e4, top: 1, br: [0, 0, 0], bm: 0, mc: [1, 1, 1], g: .5, gain: 1 }; return { aBr: { value: new V3(...a.br) }, aMc: { value: new V3(...a.mc) }, aSol: { value: new V3(0, 0, 1) }, aBm: { value: a.bm }, aH: { value: a.H / b.R }, aG: { value: a.g }, aGain: { value: a.gain }, aTop: { value: 1 + a.top / b.R }, aOn: { value: b.atm ? 1 : 0 }, uCam: { value: new V3() }, uLum: { value: 1 }, expo: EXPO, uT: TEMPS, uR: { value: b.R }, uRot: { value: new THREE.Matrix3() } }; }
function habiller(b) {
  preparer(b); const U = b.U = uAtm(b), pat = { uCtr: { value: new V3() }, uOff: { value: new V3() } }, pl = b.palG ? b.palG.map(c => new V3(...hex(c))) : [new V3(), new V3(), new V3()], an = b.ann ? ANNEAUX[b.ann] || b.annR : null;
  b.uSol = { ...U, ...pat, uPole: { value: new V3(0, 1, 0) }, uCol: { value: new V3(1, 1, 1) }, uTex: { value: b.tex ? 1 : 0 }, uNuit: { value: b.terre ? 1 : 0 }, uTerra: { value: 0 }, uMerT: { value: b.merT || 0 }, uGaz: { value: b.t === 'gaz' ? 1 : 0 }, uLave: { value: b.lave ? 1 : 0 }, uGraine: { value: (b.graine || 0) % 97 }, tMap: { value: b.tex ? chTex(b.id) : vide }, tNuit: { value: b.terre ? chTex('terre-nuit') : vide }, uOmb: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uAnn: { value: new THREE.Vector4(an ? an.r0 / b.R : 0, an ? an.r1 / b.R : 0, b.ann === 'uranus' ? 0 : 1, 0) }, uB0: { value: pl[0] }, uB1: { value: pl[1] }, uB2: { value: pl[2] }, ...UOMB, ...(b.terre ? UVIL : {}), uTorche: { value: 0 }, uTy: { value: new THREE.Vector4(...(b.terre || b.vegC ? [.45, 0, 0, 0] : b.id === 'titan' ? [1.7, 0, .7, 0] : b.id === 'mars' || b.genre === 'desert' ? [1, 0, 1, 0] : b.id === 'venus' || b.genre === 'toxique' ? [.7, 1.2, 0, 0] : b.volc || b.lave ? [.9, .6, 0, 0] : b.t === 'glace' || b.genre === 'glace' ? [.35, 1, 0, .35] : [.7, 0, 0, 1])) } };
  b.sol = new Globe(b, new THREE.ShaderMaterial({ uniforms: b.uSol, vertexShader: VS_SOL, fragmentShader: FS_SOL, vertexColors: true, defines: b.terre ? { TERRE: 1 } : {} }), false);
  if (b.mer) faireMer(b);
  b.ciel = new THREE.Mesh(SPH, new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: VS_DEB + 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}', fragmentShader: FS_DEB + GL_ATM + GL_TON + `varying vec3 vW;uniform vec3 uCam;uniform float uLum;void main(){
#include <logdepthbuf_fragment>
vec3 V=normalize(vW);vec2 h=sph(uCam,V,aTop);if(h.y<0.)discard;vec2 s=sph(uCam,V,.9995);float t1=s.x>0.&&s.x<1e8?s.x:h.y;vec3 tr;vec4 a=air(uCam,V,max(h.x,0.),t1,${GN < 32 ? 12 : 18},tr);vec3 c=ton(a.rgb*uLum);gl_FragColor=vec4(c,clamp(max(a.a,max(c.r,max(c.g,c.b))*.96),0.,1.));}` })); b.ciel.frustumCulled = false; b.ciel.visible = false; b.ciel.renderOrder = 4; b.ciel.scale.setScalar(b.R + (b.atm?.top || 0) * 1.02); SC.add(b.ciel);
  if (b.nuages || b.merT) faireNuages(b); if (an) faireAnneau(b, an);
}
const SPH = new THREE.SphereGeometry(1, 160, 100);
function faireMer(b) { b.uMer = { ...b.U, uCtr: { value: new V3() }, uOff: { value: new V3() }, uMerC: { value: new V3(...hex(b.merC || '#0a3350')).multiplyScalar(.28) }, uAlpha: { value: .82 }, uGel: { value: b.terre ? .93 : b.neige ? b.neige + .05 : 0 } }; b.eau = new Globe(b, new THREE.ShaderMaterial({ uniforms: b.uMer, vertexShader: VS_SOL, fragmentShader: FS_MER, vertexColors: true, transparent: true }), true); }
function faireNuages(b) {
  b.uNu = { ...b.U, tN: { value: b.terre ? chTex('terre-nuages') : vide }, uReel: { value: b.terre ? 1 : 0 }, uCouv: { value: b.merT ? 0 : b.couv ?? .5 }, uCN: { value: new V3(...hex(b.cnu || '#ffffff')) }, uInv: { value: new THREE.Matrix3() }, uGr: { value: (b.graine || 3) % 50 } }; b.hNu = b.hNu || 9000;
  b.nu = new THREE.Mesh(SPH, new THREE.ShaderMaterial({ uniforms: b.uNu, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: VS_DEB + 'varying vec3 vW,vD;void main(){vD=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}', fragmentShader: FS_DEB + GL_BRUIT + GL_ATM + GL_TON + `varying vec3 vW,vD;uniform vec3 uCam,uCN;uniform float uR,uLum,uT,uReel,uCouv,uGr;uniform sampler2D tN;
void main(){
#include <logdepthbuf_fragment>
vec3 d=normalize(vD);float z=length(vW);vec3 V=vW/z;float k;float fin=smoothstep(3e6,2e5,z);
if(uReel>.5){vec2 u=vec2(atan(-d.z,d.x)*.15915494+.5+uT*2e-6,asin(d.y)*.31830989+.5);vec2 a=dFdx(u),b=dFdy(u);if(abs(a.x)>.5)a.x-=sign(a.x);if(abs(b.x)>.5)b.x-=sign(b.x);k=textureGrad(tN,u,a,b).r;k=sqrt(k);k=smoothstep(.12,.95,k+((fb3(d*260.)-.47)*.4+(fb3(d*2400.+uT*.004)-.47)*.8*fin)*smoothstep(.05,.35,k));}
else{vec3 q=d*2.6+uGr;float w=fb3(q+uT*.0008);k=fb3(q*vec3(1.6,3.4,1.6)+w*3.2)*.72+fb3(d*34.+w*4.)*.3+(fb3(d*420.)-.47)*.35*fin;k=smoothstep(.78-uCouv*.55,1.0-uCouv*.42,k);}
if(k<.004)discard;vec3 P=uCam+vW/uR,up=normalize(P);float hs=dot(up,aSol);vec3 T=trSol(P*1.001);float des=dot(uCam,uCam)<dot(P,P)?.62:1.;float ep=mix(1.,.72,k*step(des,.9));vec3 c=uCN*(T*smoothstep(-.12,.5,hs)*1.45*des*ep+vec3(.3,.37,.46)*smoothstep(-.15,.4,hs)*.55);c+=uCN*T*pow(max(dot(V,aSol),0.),14.)*1.2*step(des,.9)*(1.-k);
vec3 tr;vec2 h=sph(uCam,V,aTop);vec4 a=air(uCam,V,max(h.x,0.),z/uR,6,tr);c=(c*tr+a.rgb)*uLum;gl_FragColor=vec4(ton(c),k*.96*smoothstep(150.,2500.,z));}` })); b.nu.frustumCulled = false; b.nu.scale.setScalar(b.R + b.hNu); b.nu.visible = false; b.nu.renderOrder = 3; SC.add(b.nu);
}
function faireAnneau(b, an) {
  const g = new THREE.RingGeometry(an.r0, an.r1, 256, 1).rotateX(-Math.PI / 2); b.uAn = { ...b.U, uR0: { value: an.r0 }, uR1: { value: an.r1 }, uSt: { value: b.ann === 'saturne' ? 1 : b.ann === 'uranus' ? 2 : 0 }, uCo: { value: new V3(...hex(an.c || '#dcc8a4')) }, uGr: { value: (b.graine || 1) % 77 }, uPl: { value: b.R } };
  b.an = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: b.uAn, side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: VS_DEB + 'varying vec3 vW,vP;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;\n#include <logdepthbuf_vertex>\n}', fragmentShader: FS_DEB + GL_BRUIT + GL_TON + `varying vec3 vW,vP;uniform vec3 uCam,aSol,uCo;uniform float uR,uR0,uR1,uSt,uGr,uLum;
float bd(float r,float a,float b){return smoothstep(a,a+.15,r)*smoothstep(b,b-.15,r);}
void main(){
#include <logdepthbuf_fragment>
float r=length(vP.xz),km=r/1e6,z=length(vW);float w=fwidth(km);float f=n3(vec3(km*2.6,uGr,1.))*.5+mix(.5,n3(vec3(km*14.,uGr,2.)),smoothstep(.12,.02,w))*.32+mix(.5,n3(vec3(km*90.,uGr,3.)),smoothstep(.02,.003,w))*.3;float o;vec3 c=uCo;
if(uSt>.5&&uSt<1.5){o=bd(km,74.5,92.)*(.12+.2*f)+bd(km,92.,117.58)*(.62+.45*f)+bd(km,117.58,122.17)*.07+bd(km,122.17,136.78)*(.4+.35*f)*(1.-smoothstep(.4,.12,abs(km-133.59)))+smoothstep(.12,.0,abs(km-140.18))*.3;c=mix(vec3(.55,.48,.4),vec3(.93,.83,.66),clamp((f-.2)*1.4,0.,1.));c=mix(c,vec3(.72,.68,.62),smoothstep(118.,124.,km));}
else if(uSt>1.5){o=0.;for(int i=0;i<9;i++){float k=i==0?41.84:i==1?42.23:i==2?42.57:i==3?44.72:i==4?45.66:i==5?47.18:i==6?47.63:i==7?48.3:51.15;o+=smoothstep(max(.05,w*1.4),0.,abs(km-k))*(i==8?.55:.22);}c=vec3(.3,.3,.32);}
else o=smoothstep(uR0,uR0*1.05,r)*smoothstep(uR1,uR1*.97,r)*smoothstep(.28,.75,f)*.9;
vec3 P=uCam*uR+vW;float t=-dot(P,aSol);float om=1.;if(t>0.){float g=length(P+aSol*t)/uR;om=smoothstep(.985,1.012,g);}
vec3 V=vW/z;float dif=.75+.9*pow(max(dot(V,aSol),0.),6.);float pr=smoothstep(200.,30000.,z);c*=(om*dif*1.15+.015)*uLum;gl_FragColor=vec4(ton(c),clamp(o,0.,1.)*pr);}` })); b.an.frustumCulled = false; b.an.visible = false; b.an.renderOrder = 5; SC.add(b.an);
}
/* Distance de détail, position et lumière d'un astre pour l'image courante */
function majAstre(b, rel, dSol, det, lum) {
  const D = rel.length(), an = b.R / D, vu = an > 7e-4; b.D = D; b.ang = an; if (!vu) { if (b.actif) { b.sol.vus.forEach(m => m.visible = false); b.eau?.vus.forEach(m => m.visible = false); for (const k of ['ciel', 'nu', 'an']) if (b[k]) b[k].visible = false; b.actif = false; if (an < 2e-5) { b.sol.detruire(); b.eau?.detruire(); } } return []; }
  b.actif = true; const qi = b.q.clone().invert(), cam = rel.clone().negate().applyQuaternion(qi); b.cf = cam; b.U.uCam.value.copy(rel).negate().divideScalar(b.R); b.U.aSol.value.copy(dSol); b.U.uLum.value = lum; const m4 = new THREE.Matrix4().makeRotationFromQuaternion(b.q); b.U.uRot.value.setFromMatrix4(m4); b.uSol.uPole.value.set(0, 1, 0).applyQuaternion(b.q);
  const te = b.terra || 0; if (b.merT) { b.uSol.uTerra.value = te; const a = b.atm, k = te; b.U.aBr.value.set(lerp(a.br[0], 24, k), lerp(a.br[1], 58, k), lerp(a.br[2], 140, k)); b.U.aBm.value = lerp(a.bm, 7, k); b.U.aGain.value = lerp(a.gain, 1.15, k); b.uNu.uCouv.value = te * .55; if (te > .35 && !b.eau) { b.mer = 1; faireMer(b); } if (b.eau) b.niv = b.merT - 1800 * (1 - sst(.35, .95, te)); }
  let f = b.sol.maj(cam, rel, b.q, det); if (b.eau) f = f.concat(b.eau.maj(cam, rel, b.q, det * .8)); b.ciel.visible = !!b.atm; b.ciel.position.copy(rel); if (b.nu) { b.nu.visible = !b.merT || te > .25; b.nu.position.copy(rel); b.nu.quaternion.copy(b.q); } if (b.an) { b.an.visible = true; b.an.position.copy(rel); b.an.quaternion.copy(b.q0); } return f;
}
function construireMailles(files, ms) { files.sort((a, b) => a[0] - b[0]); VITESSE.attente = files.length; const t = performance.now(); for (const [, o, g] of files) { g.batir(o); if (performance.now() - t > ms) break; } }

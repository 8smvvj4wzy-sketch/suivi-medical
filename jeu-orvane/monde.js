/* Les Cloches d'Orvane — le monde : relief, régions, végétation, bâtiments, ciel.
   Repère : x vers l'est, z vers le sud, y vers le haut. Le niveau de l'eau est y = 0. */
const T3 = THREE;
const TAILLE = 1400, SEG = 256, CELL = TAILLE / SEG, NV = SEG + 1;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const dist2 = (x, z, a, b) => Math.hypot(x - a, z - b);
function graine(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- Bruit ---------- */
const hache = (() => { const r = graine(77), t = new Float32Array(65536); for (let i = 0; i < 65536; i++) t[i] = r(); return (x, y) => t[((x & 255) << 8) | (y & 255)]; })();
function bruit(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(hache(xi, yi), hache(xi + 1, yi), u), lerp(hache(xi, yi + 1), hache(xi + 1, yi + 1), u), v);
}
function fbm(x, y, o = 4) { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * bruit(x, y); n += a; a *= .5; x = x * 2.03 + 17; y = y * 2.03 + 9; } return s / n; }

/* ---------- Géographie ---------- */
const REGIONS = {
  h: { nom: 'Prairies de Halme', x: 0, z: 400, niv: 1 },
  s: { nom: 'Sylve Rousse', x: -430, z: -10, niv: 1.3 },
  e: { nom: 'Salines d’Ocre', x: 440, z: 0, niv: 1.6 },
  g: { nom: 'Monts de Givre', x: 0, z: -430, niv: 1.9 },
  c: { nom: 'Lac Muet', x: 0, z: 0, niv: 2 }
};
const CLOCHES = {
  h: { nom: 'Cloche des Moissons', x: 170, z: 300, note: 196, don: 'Résonance', effet: 'Touche R : une onde de choc repousse tout autour de toi.' },
  s: { nom: 'Cloche des Racines', x: -480, z: -100, note: 220, don: 'Pas de feuille', effet: 'Tu peux sauter une seconde fois en plein air.' },
  e: { nom: 'Cloche de Sel', x: 505, z: -70, note: 262, don: 'Cœur de sel', effet: 'Ta vie remonte lentement hors des combats.' },
  g: { nom: 'Cloche des Neiges', x: 30, z: -440, note: 294, don: 'Battant ardent', effet: 'Tes coups font 40 % de dégâts en plus.' }
};
const VILLAGES = [
  { r: 'h', nom: 'Halme', x: 0, z: 395 }, { r: 's', nom: 'Racinelle', x: -360, z: 25 },
  { r: 'e', nom: 'Dunsel', x: 365, z: 45 }, { r: 'g', nom: 'Refuge de Harro', x: -60, z: -300 }
];
const CAMPS = [
  { x: -150, z: 330 }, { x: 90, z: 480 }, { x: -270, z: 190 }, { x: -520, z: 90 },
  { x: 290, z: 200 }, { x: 420, z: -210 }, { x: 180, z: -390 }, { x: -230, z: -360 }
];
const ROUTES = [
  [[0, 395], [15, 300], [-5, 220], [0, 138]],
  [[0, 395], [80, 370], [170, 300]],
  [[-5, 220], [-110, 200], [-200, 150], [-300, 80], [-360, 25], [-430, -30], [-480, -100]],
  [[-5, 220], [120, 200], [230, 130], [300, 60], [365, 45], [440, -10], [505, -70]],
  [[-360, 25], [-300, -100], [-220, -200], [-130, -260], [-60, -300], [-50, -370], [30, -440]],
  [[365, 45], [290, -110], [200, -210], [60, -270], [-60, -300]]
];
function poids(x, z) {
  const o = {}; let s = 0;
  for (const k of 'hseg') { const r = REGIONS[k], d = (x - r.x) ** 2 + (z - r.z) ** 2; s += o[k] = Math.exp(-d / 52000); }
  for (const k of 'hseg') o[k] /= s || 1;
  return o;
}
function regionEn(x, z) {
  if (Math.hypot(x, z) < 128) return 'c';
  const p = poids(x + (fbm(x * .02, z * .02, 2) - .5) * 50, z); let b = 'h'; for (const k of 'seg') if (p[k] > p[b]) b = k; return b;
}
function hBrute(x, z) {
  const p = poids(x, z), n = fbm(x * .008 + 5, z * .008 + 3), d = fbm(x * .035, z * .035, 3) - .5;
  const crete = 1 - Math.abs(2 * fbm(x * .0085 + 40, z * .0085 + 12, 5) - 1);
  const mesa = sstep(.55, .6, fbm(x * .013 + 90, z * .013 + 50, 3)) * 26 + sstep(.64, .67, fbm(x * .013 + 90, z * .013 + 50, 3)) * 16;
  let h = p.h * (3 + 22 * n + 3 * d) + p.s * (4 + 36 * n + 6 * d) + p.e * (6 + 7 * n + mesa) + p.g * (22 + 130 * crete ** 3 + 8 * d);
  const r = Math.hypot(x, z), cote = r + (fbm(x * .006 + 60, z * .006 + 20, 3) - .5) * 170;
  h = lerp(h, -22, sstep(545, 660, cote));
  h = lerp(-11, h, sstep(100, 165, r));
  if (r < 62) h = lerp(7, -11, sstep(43, 60, r));
  return h;
}

/* ---------- Grille de relief ---------- */
const H = new Float32Array(NV * NV), RD = new Float32Array(NV * NV).fill(99);
{
  const plats = [];
  const plat = (x, z, r) => plats.push({ x, z, r, h: Math.max(3.5, hBrute(x, z)) });
  VILLAGES.forEach(v => plat(v.x, v.z, 40)); Object.values(CLOCHES).forEach(c => plat(c.x, c.z, 26)); CAMPS.forEach(c => plat(c.x, c.z, 16));
  const hPlat = (x, z) => { for (const p of plats) if (dist2(x, z, p.x, p.z) < 6) return p.h; return null; };
  const pts = [];
  for (const r of ROUTES) {
    const l = [];
    for (let i = 0; i < r.length - 1; i++) {
      const [ax, az] = r[i], [bx, bz] = r[i + 1], n = Math.ceil(dist2(ax, az, bx, bz) / 5);
      for (let j = i ? 1 : 0; j <= n; j++) {
        const t = j / n, x = lerp(ax, bx, t) + Math.sin(t * Math.PI * 2) * 5, z = lerp(az, bz, t) + Math.sin(t * Math.PI * 2) * 4;
        const f = hPlat(x, z); l.push({ x, z, h: f ?? Math.max(2.5, hBrute(x, z)), f: f != null });
      }
    }
    for (let k = 0; k < 160; k++) for (let i = 1; i < l.length - 1; i++) if (!l[i].f) l[i].h = Math.max(1.6, (l[i - 1].h + l[i].h + l[i + 1].h) / 3);
    pts.push(...l);
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) {
    const x = i * CELL - TAILLE / 2, z = j * CELL - TAILLE / 2, k = j * NV + i;
    let h = hBrute(x, z), bd = 1e9, bh = 0;
    for (const p of pts) { const dx = p.x - x, dz = p.z - z; if (dx > 32 || dx < -32) continue; const d = dx * dx + dz * dz; if (d < bd) { bd = d; bh = p.h; } }
    bd = Math.sqrt(bd); RD[k] = bd;
    if (bd < 30) h = lerp(bh, h, sstep(5, 30, bd));
    for (const p of plats) { const d = dist2(x, z, p.x, p.z); if (d < p.r * 1.9) h = lerp(p.h, h, sstep(p.r * .8, p.r * 1.9, d)); }
    H[k] = h;
  }
}
function hauteur(x, z) {
  const gx = clamp((x + TAILLE / 2) / CELL, 0, SEG - .001), gz = clamp((z + TAILLE / 2) / CELL, 0, SEG - .001);
  const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = j * NV + i;
  const a = H[k], d = H[k + 1], b = H[k + NV], c = H[k + NV + 1];
  return fx + fz <= 1 ? a + fx * (d - a) + fz * (b - a) : c + (1 - fx) * (b - c) + (1 - fz) * (d - c);
}
function pente(x, z) { const e = 2; return Math.hypot(hauteur(x + e, z) - hauteur(x - e, z), hauteur(x, z + e) - hauteur(x, z - e)) / (2 * e); }
/* Point peu pentu et hors de l'eau le plus proche */
function plan(x, z) { for (let r = 0; r < 60; r += 3) for (let a = 0; a < 6.28; a += .5) { const u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (pente(u, v) < .6 && hauteur(u, v) > 2) return [u, v]; } return [x, z]; }
const route = (x, z) => RD[clamp(Math.round((z + TAILLE / 2) / CELL), 0, SEG) * NV + clamp(Math.round((x + TAILLE / 2) / CELL), 0, SEG)];

/* ---------- Petites briques de géométrie ---------- */
const _c = new T3.Color();
function piece(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  g = g.index ? g.toNonIndexed() : g; g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); g.userData.c = c; return g;
}
const box = (w, h, d, c, ...p) => piece(new T3.BoxGeometry(w, h, d), c, ...p);
const cyl = (a, b, h, n, c, ...p) => piece(new T3.CylinderGeometry(a, b, h, n), c, ...p);
const sph = (r, d, c, ...p) => piece(new T3.IcosahedronGeometry(r, d), c, ...p);
const tor = (r, t, a, c, ...p) => piece(new T3.TorusGeometry(r, t, 5, 12, a), c, ...p);
const tourne = (pts, n, c, ...p) => piece(new T3.LatheGeometry(pts.map(q => new T3.Vector2(...q)), n), c, ...p);
function fusion(...ps) {
  let n = 0; ps = ps.flat(); for (const p of ps) n += p.attributes.position.count;
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const p of ps) {
    P.set(p.attributes.position.array, o * 3); _c.set(p.userData.c);
    for (let i = 0; i < p.attributes.position.count; i++) {
      const v = 1 + (hache(i / 3 | 0, o) - .5) * .1; // légère variation par facette
      C[(o + i) * 3] = _c.r * v; C[(o + i) * 3 + 1] = _c.g * v; C[(o + i) * 3 + 2] = _c.b * v;
    }
    o += p.attributes.position.count;
  }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('color', new T3.BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const MAT = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide });
function objet(g, x = 0, y = 0, z = 0, ry = 0, m = MAT) { const o = new T3.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; return o; }

/* ---------- Obstacles ---------- */
const OBST = new Map(), cle = (x, z) => (Math.floor(x / 12) + 500) * 1000 + Math.floor(z / 12) + 500;
function obstacle(x, z, r) { const k = cle(x, z); OBST.has(k) || OBST.set(k, []); OBST.get(k).push({ x, z, r }); }
function pousser(p, r) {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of OBST.get(cle(p.x + i * 12, p.z + j * 12)) || []) {
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.r + r;
    if (d < m) { const q = d || .01; p.x = o.x + dx / q * m; p.z = o.z + dz / q * m; }
  }
}

/* ---------- Construction de la scène ---------- */
const scene = new T3.Scene();
scene.fog = new T3.FogExp2(0xb8cfd0, .002);
const U = { temps: { value: 0 }, soleil: { value: new T3.Vector3(0, 1, 0) }, haut: { value: new T3.Color() }, bas: { value: new T3.Color() }, halo: { value: new T3.Color() }, nuit: { value: 0 }, voile: { value: 0 } };
const BRUIT_GLSL = `float ha(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1,0)),f.x),mix(ha(i+vec2(0,1)),ha(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return br(p)*.5+br(p*2.1+7.)*.27+br(p*4.3+3.)*.15+br(p*8.7)*.08;}`;

function batirSol() {
  const g = new T3.PlaneGeometry(TAILLE, TAILLE, SEG, SEG); g.rotateX(-Math.PI / 2);
  const P = g.attributes.position, C = new Float32Array(P.count * 3), tmp = new T3.Color(), a = new T3.Color();
  const K = { h: '#86a648', h2: '#b3b355', s: '#97793a', s2: '#7b7b38', e: '#ecdcc4', e2: '#cf8f5f', g: '#eaf1f5', g2: '#8f9fa6', roc: '#77736d', rocE: '#b8683f', rocG: '#5f6a78', sable: '#dcc592', route: '#bfa071', fond: '#3f6a66' };
  for (const k in K) K[k] = new T3.Color(K[k]);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), h = H[i]; P.setY(i, h);
    const p = poids(x + (bruit(x * .05, z * .05) - .5) * 60, z + (bruit(x * .05 + 9, z * .05) - .5) * 60), n = fbm(x * .03, z * .03, 3), s = pente(x, z);
    tmp.setRGB(0, 0, 0); const add = (c, w) => { tmp.r += c.r * w; tmp.g += c.g * w; tmp.b += c.b * w; };
    const m = sstep(.38, .62, n);
    add(a.copy(K.h).lerp(K.h2, m), p.h); add(a.copy(K.s).lerp(K.s2, m), p.s); add(a.copy(K.e).lerp(K.e2, sstep(6, 34, h) * .8 + m * .15), p.e); add(a.copy(K.g2).lerp(K.g, sstep(14, 34, h + n * 14)), p.g);
    a.copy(K.roc).lerp(K.rocE, p.e).lerp(K.rocG, p.g); tmp.lerp(a, sstep(.62, 1.05, s) * .9);
    tmp.lerp(K.sable, 1 - sstep(1.2, 3.4, h + n)); tmp.lerp(K.fond, 1 - sstep(-5, -.4, h));
    tmp.lerp(K.route, (1 - sstep(2.2, 6.5, RD[i])) * .85);
    if (Math.hypot(x, z) < 50) tmp.lerp(K.rocG, .75);
    C[i * 3] = tmp.r; C[i * 3 + 1] = tmp.g; C[i * 3 + 2] = tmp.b;
  }
  g.setAttribute('color', new T3.BufferAttribute(C, 3)); g.computeVertexNormals();
  const m = new T3.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + BRUIT_GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gr=fb(vW.xz*.55),gt=br(vW.xz*.07);diffuseColor.rgb*=.80+gr*.32+gt*.1;');
  };
  const o = new T3.Mesh(g, m); o.receiveShadow = true; scene.add(o);
}

function batirEau() {
  const D = new Uint8Array(NV * NV * 4); for (let i = 0; i < NV * NV; i++) { D[i * 4] = clamp(-H[i] / 12, 0, 1) * 255; D[i * 4 + 3] = 255; }
  const t = new T3.DataTexture(D, NV, NV, T3.RGBAFormat); t.magFilter = t.minFilter = T3.LinearFilter; t.needsUpdate = true;
  const m = new T3.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U, prof: { value: t }, brume: { value: 0 }, taille: { value: TAILLE } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: BRUIT_GLSL + `varying vec3 w;uniform float temps,brume,taille,nuit;uniform sampler2D prof;uniform vec3 soleil,haut,bas,halo;
void main(){vec2 uv=w.xz/taille+.5;float d=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?1.:texture2D(prof,uv).r;
float t=temps*.6;vec2 q=w.xz*.22;float a=fb(q+vec2(t*.5,t*.3)),b=fb(q*1.3+vec2(-t*.35,t*.45)+9.);
vec3 n=normalize(vec3((a-.47)*.7,1.,(b-.47)*.7)),v=normalize(cameraPosition-w);
float f=pow(1.-max(dot(n,v),0.),3.);vec3 ref=mix(bas,haut,.45);
vec3 c=mix(mix(vec3(.20,.55,.52),vec3(.05,.22,.28),smoothstep(0.,.8,d)),ref,f*.75)*(1.-nuit*.6);
c+=halo*pow(max(dot(reflect(-v,n),soleil),0.),90.)*.9;
float e=smoothstep(.09,.0,d)*smoothstep(.35,.6,fb(w.xz*.8+t*.5)+.12*sin(d*90.-temps*1.6));c=mix(c,vec3(.93,.97,.95)*(1.-nuit*.5),e*.8);
float z=length(cameraPosition-w);float g=1.-exp(-brume*brume*z*z);gl_FragColor=vec4(mix(c,bas,g),mix(.72+.24*smoothstep(0.,.35,d),1.,max(g,f)));}`
  });
  const o = new T3.Mesh(new T3.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2), m); o.renderOrder = 1; scene.add(o); return o;
}

function batirCiel() {
  const m = new T3.ShaderMaterial({
    side: T3.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: BRUIT_GLSL + `varying vec3 d;uniform vec3 soleil,haut,bas,halo;uniform float temps,nuit,voile;
void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(bas,haut,1.-pow(1.-y,2.6));float s=max(dot(n,soleil),0.);
c+=halo*(pow(s,8.)*.28+pow(s,60.)*.3);c=mix(c,vec3(1.,.96,.86),smoothstep(.9985,.9992,s)*(1.-voile));
vec3 l=normalize(vec3(-soleil.x,abs(soleil.y)+.25,-soleil.z));float mo=smoothstep(.9988,.9993,dot(n,l))*nuit;c=mix(c,vec3(.93,.95,.9)*(.8+.2*br(n.xy*80.)),mo);
if(y>.02){vec2 p=n.xz/(y+.12);float st=step(.9965,ha(floor(p*70.)))*nuit*smoothstep(.05,.35,y);c+=st*(.6+.4*sin(temps*2.+p.x*40.));
float k=fb(p*1.1+temps*.006);float cl=smoothstep(.5,.78,k)*smoothstep(.02,.2,y);vec3 cc=mix(mix(vec3(1.),bas,.35),halo,.22)*(1.-nuit*.72);c=mix(c,cc,cl*.8);}
gl_FragColor=vec4(mix(c,bas,voile*(1.-y*.5)),1.);}`
  });
  const o = new T3.Mesh(new T3.IcosahedronGeometry(10, 4), m); o.frustumCulled = false; o.renderOrder = -10; scene.add(o);
}

/* ---------- Végétation et rochers, par secteurs ---------- */
const SECT = [];
function batirNature() {
  const rnd = graine(4242);
  const f = (...a) => fusion(a);
  const MODELES = {
    chene: [f(cyl(.3, .5, 3.4, 6, '#6d5138', 0, 1.7, 0), sph(2.3, 1, '#6d9440', 0, 4.8, 0, 0, 0, 0, 1, .85, 1), sph(1.6, 1, '#7fa348', 1.4, 4, .7), sph(1.5, 1, '#5d8439', -1.3, 4.2, -.6)), .55],
    peuplier: [f(cyl(.2, .32, 2, 5, '#7a6148', 0, 1, 0), sph(1.25, 1, '#8aa84a', 0, 5, 0, 0, 0, 0, 1, 2.9, 1)), .4],
    geant: [f(cyl(.75, 1.5, 15, 7, '#5b3b30', 0, 7.5, 0), cyl(.12, .5, 5, 5, '#5b3b30', 1.6, 10.5, 0, 0, 0, -.9), sph(5, 1, '#b8552b', 0, 17, 0, 0, 0, 0, 1, .55, 1), sph(3.6, 1, '#cf7533', 3, 14.5, 1.4, 0, 0, 0, 1, .55, 1), sph(3.4, 1, '#a14226', -2.9, 15, -1.6, 0, 0, 0, 1, .55, 1)), 1.4],
    bouleau: [f(cyl(.16, .25, 5, 5, '#e6ddcc', 0, 2.5, 0), sph(1.6, 1, '#e0a03a', 0, 5.8, 0, 0, 0, 0, 1, 1.35, 1), sph(1, 1, '#d18a2e', .9, 4.6, .3)), .35],
    sapin: [f(cyl(.22, .36, 2, 5, '#4f3f36', 0, 1, 0), cyl(0, 2.1, 3, 7, '#33585a', 0, 2.8, 0), cyl(0, 1.65, 2.7, 7, '#3f6a69', 0, 4.4, 0, 0, .4), cyl(0, 1.15, 2.4, 7, '#dfeaee', 0, 6, 0, 0, .8)), .5],
    aiguille: [f(cyl(.5, 1.3, 6, 6, '#c97e50', 0, 3, 0, .05), cyl(1.2, .7, 1.6, 6, '#e3b48a', .15, 6.4, 0), cyl(.5, 1.1, 1, 6, '#f1e4d0', .15, 7.6, 0)), 1.2],
    cristal: [f(cyl(0, .55, 2.8, 5, '#fbf3ea', 0, 1.2, 0, .1), cyl(0, .4, 1.9, 5, '#f0d9cf', .6, .8, .2, 0, 0, -.45), cyl(0, .35, 1.6, 5, '#fff', -.5, .6, -.2, 0, 0, .5)), .6],
    roc: [f(sph(1.2, 0, '#85827a', 0, .5, 0, .3, .5, 0, 1.2, .8, 1), sph(.7, 0, '#96928a', 1, .3, .5)), 1.2],
    rocG: [f(sph(1.4, 0, '#6d7886', 0, .6, 0, .3, .5, 0, 1, 1.1, .9), sph(.9, 0, '#eef4f7', 0, 1.6, 0, 0, .5, 0, 1.1, .5, 1)), 1.2]
  };
  const par = {};
  for (let i = 0; i < 9500; i++) {
    const x = (rnd() - .5) * 1300, z = (rnd() - .5) * 1300, h = hauteur(x, z), u = rnd(), q = rnd();
    if (h < 2.2 || route(x, z) < 8 || Math.hypot(x, z) < 128 || pente(x, z) > .85) continue;
    if (VILLAGES.some(v => dist2(x, z, v.x, v.z) < 46) || Object.values(CLOCHES).some(v => dist2(x, z, v.x, v.z) < 27) || CAMPS.some(v => dist2(x, z, v.x, v.z) < 17)) continue;
    const r = regionEn(x, z), bois = fbm(x * .013 + 3, z * .013 + 8, 3); let t;
    if (r === 'h') { if (u > (bois > .53 ? .62 : .1)) continue; t = q < .55 ? 'chene' : q < .85 ? 'peuplier' : 'roc'; }
    else if (r === 's') { if (u > (bois > .42 ? .7 : .28)) continue; t = q < .5 ? 'geant' : q < .92 ? 'bouleau' : 'roc'; }
    else if (r === 'g') { if (u > (h < 62 ? .5 : .1)) continue; t = q < .8 && h < 70 ? 'sapin' : 'rocG'; }
    else { if (u > .16) continue; t = q < .42 ? 'aiguille' : 'cristal'; }
    const s = .75 + rnd() * .65, k = t + '|' + Math.floor((x + 700) / 175) + '|' + Math.floor((z + 700) / 175);
    (par[k] ||= []).push([x, h - .15, z, rnd() * 6.28, s]); obstacle(x, z, MODELES[t][1] * s);
  }
  const m4 = new T3.Matrix4(), q = new T3.Quaternion(), ax = new T3.Vector3(0, 1, 0), v = new T3.Vector3(), sc = new T3.Vector3();
  for (const k in par) {
    const [t, i, j] = k.split('|'), l = par[k], o = new T3.InstancedMesh(MODELES[t][0], MAT, l.length);
    l.forEach((p, n) => o.setMatrixAt(n, m4.compose(v.set(p[0], p[1], p[2]), q.setFromAxisAngle(ax, p[3]), sc.setScalar(p[4]))));
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; scene.add(o);
    SECT.push({ o, x: i * 175 - 612.5, z: j * 175 - 612.5 });
  }
}
function trierSecteurs(cam, dir, portee) {
  for (const s of SECT) { const dx = s.x - cam.x, dz = s.z - cam.z, d = Math.hypot(dx, dz); s.o.visible = d < 150 || (d < portee && dx * dir.x + dz * dir.z > d * .3 - 130); }
}

/* Herbe : un tapis de touffes qui suit le joueur */
let herbe, NH = 0;
function batirHerbe(n) {
  NH = n; const g = new T3.BufferGeometry(), P = [], C = [];
  for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * .16, z = Math.sin(a) * .16, dx = Math.cos(a + 1) * .034, dz = Math.sin(a + 1) * .034, h = .3 + i * .07; P.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 2.3, h, z * 2.3); C.push(.78, .78, .74, .78, .78, .74, 1.12, 1.12, 1.02); }
  g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3));
  g.setAttribute('normal', new T3.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const m = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.temps = U.temps; s.vertexShader = 'uniform float temps;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 ip=instanceMatrix[3].xyz;float vt=sin(temps*1.7+ip.x*.35+ip.z*.22)+.4*sin(temps*3.9+ip.x);transformed.x+=vt*.11*position.y;transformed.z+=vt*.06*position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'); }; // éclairée comme le sol
  herbe = new T3.InstancedMesh(g, m, n); herbe.frustumCulled = false; herbe.receiveShadow = true;
  herbe.setColorAt(0, new T3.Color(1, 1, 1)); scene.add(herbe);
}
const hp0 = { x: 1e9, z: 0 };
function majHerbe(px, pz) {
  if (dist2(px, pz, hp0.x, hp0.z) < 5) return; hp0.x = px; hp0.z = pz;
  const cote = Math.sqrt(NH) | 0, pas = 84 / cote, i0 = Math.round(px / pas) - (cote >> 1), j0 = Math.round(pz / pas) - (cote >> 1), A = herbe.instanceMatrix.array, B = herbe.instanceColor.array; let n = 0;
  const COL = { h: [.60, .74, .30], s: [.72, .50, .22], g: [.80, .88, .90], e: [.86, .66, .42], c: [.45, .58, .42] };
  for (let j = 0; j < cote; j++) for (let i = 0; i < cote; i++) {
    const gx = i0 + i, gz = j0 + j, r1 = hache(gx * 7 + gz, gz * 3 + 11), r2 = hache(gz * 5 + 31, gx * 11 + 5), x = (gx + r1) * pas, z = (gz + r2) * pas, d = dist2(x, z, px, pz);
    if (d > 42) continue; const h = hauteur(x, z); if (h < 2.6 || route(x, z) < 4.6 || Math.hypot(x, z) < 60 || VILLAGES.some(v => dist2(x, z, v.x, v.z) < 13 + r1 * 5)) continue;
    const w = poids(x, z), k = Math.hypot(x, z) < 128 ? 'c' : w.g > .5 ? 'g' : w.e > .5 ? 'e' : w.s > .5 ? 's' : 'h';
    if ((k === 'g' && (h > 30 || r1 > .3)) || (k === 'e' && r1 > .16) || (k === 'c' && r1 > .4)) continue;
    const s = (.75 + r2 * .8) * (1 - sstep(30, 42, d)) * (.6 + bruit(x * .08, z * .08) * .9), a = r1 * 6.28, c = Math.cos(a) * s * 1.2, t = Math.sin(a) * s * 1.2, o = n * 16;
    A[o] = c; A[o + 1] = 0; A[o + 2] = -t; A[o + 3] = 0; A[o + 4] = 0; A[o + 5] = s; A[o + 6] = 0; A[o + 7] = 0; A[o + 8] = t; A[o + 9] = 0; A[o + 10] = c; A[o + 11] = 0; A[o + 12] = x; A[o + 13] = h - .03; A[o + 14] = z; A[o + 15] = 1;
    const q = COL[k], v = .85 + r2 * .3; B[n * 3] = q[0] * v; B[n * 3 + 1] = q[1] * v; B[n * 3 + 2] = q[2] * v; n++;
  }
  herbe.count = n; herbe.instanceMatrix.needsUpdate = herbe.instanceColor.needsUpdate = true;
}

/* ---------- Bâtiments ---------- */
function maison(st, rnd) {
  if (st === 'e') { const c = rnd() < .5 ? '#f0e2cd' : '#e2bd97'; return fusion(cyl(3, 3.3, 3.4, 10, c, 0, 1.7, 0), sph(3, 2, '#d17f52', 0, 3.3, 0, 0, 0, 0, 1, .7, 1), cyl(.2, .3, 1.2, 6, '#3f8f86', 0, 5.8, 0), box(1.3, 2.1, .5, '#2f6d69', 0, 1.05, 3.1), box(.7, .7, .3, '#ffd98a', 1.9, 2, 2.6, 0, .6), cyl(1.4, 1.5, 2.2, 8, c, 3.4, 1.1, -.8), sph(1.4, 1, '#d17f52', 3.4, 2.2, -.8, 0, 0, 0, 1, .6, 1)); }
  const p = { h: ['#e9d8b4', '#3f8a7a', '#6b4a32'], s: ['#7a4a35', '#c98a3a', '#43291f'], g: ['#78828e', '#e6eef2', '#4b3b33'] }[st], L = 5.6 + rnd() * 1.6, pr = new T3.CylinderGeometry(0, 1, 1, 4, 1); pr.rotateY(Math.PI / 4);
  return fusion(box(L, 3.2, 5, p[0], 0, 1.6, 0), box(L + .3, .5, 5.3, '#7b766f', 0, .25, 0), piece(pr, p[1], 0, 5, 0, 0, 0, 0, L * .92, 4, 4.5),
    ...[-1, 1].flatMap(s => [box(.25, 3.2, .25, p[2], s * L / 2, 1.6, 2.5), box(.25, 3.2, .25, p[2], s * L / 2, 1.6, -2.5), box(.9, .9, .15, '#ffd98a', s * L * .3, 1.9, 2.52), box(.12, .95, .2, p[2], s * L * .3, 1.9, 2.55)]),
    box(L, .22, .2, p[2], 0, 3, 2.52), box(1.2, 2.2, .2, p[2], 0, 1.3, 2.55), box(.8, 2.6, .8, '#7b766f', L * .3, 5.4, -1), box(.95, .25, .95, '#57524d', L * .3, 6.7, -1));
}
const CLOCHE_G = () => fusion(tourne([[0, 1.5], [.35, 1.48], [.55, 1.25], [.62, .7], [.78, .3], [1.05, 0], [.95, .02], [.6, .5], [.4, 1.2], [0, 1.3]], 14, '#c97a3f'), tor(.2, .06, 6.3, '#8e5a34', 0, 1.65, 0), cyl(.05, .07, 1, 5, '#5c4030', 0, .5, 0), sph(.18, 1, '#5c4030', 0, -.02, 0), piece(new T3.TorusGeometry(.82, .05, 5, 16), '#e9b06a', 0, .3, 0, Math.PI / 2));
const FEUX = []; // {x,y,z} pour les flammes animées
const DYN = { cloches: {}, coffres: [], lunaires: [], steles: [], carillons: [], braseros: [], pont: null };
const lueur = (c, o = 1) => new T3.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, fog: true });

function batirLieux() {
  const rnd = graine(99), pose = (g, x, z, ry = 0, dy = 0, m = MAT) => { const o = objet(g, x, hauteur(x, z) + dy, z, ry, m); scene.add(o); return o; };
  const feu = fusion(...[0, 1, 2, 3, 4, 5, 6].map(i => sph(.28, 0, '#77736d', Math.cos(i * .9) * .9, .12, Math.sin(i * .9) * .9)), cyl(.12, .14, 1.4, 5, '#5b3b28', 0, .3, 0, 1.2), cyl(.12, .14, 1.4, 5, '#6b4730', 0, .3, 0, 1.2, 2));
  const lampe = fusion(cyl(.08, .12, 3, 5, '#4f3c30', 0, 1.5, 0), box(.7, .1, .1, '#4f3c30', .3, 2.9, 0), box(.34, .45, .34, '#ffd27a', .6, 2.55, 0), cyl(0, .3, .25, 4, '#3f8a7a', .6, 2.9, 0));
  const tonneau = fusion(cyl(.4, .4, 1, 8, '#8a5f3b', 0, .5, 0), cyl(.43, .43, .12, 8, '#4a4a4a', 0, .75, 0), cyl(.43, .43, .12, 8, '#4a4a4a', 0, .25, 0), box(.8, .8, .8, '#a5794a', 1, .4, .2, 0, .4));
  for (const v of VILLAGES) {
    const n = { h: 9, s: 6, e: 7, g: 4 }[v.r];
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28 + .35, d = 21 + (i % 2) * 7, x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d;
      if (route(x, z) < 6.5) continue;
      pose(maison(v.r, rnd), x, z, Math.atan2(v.x - x, v.z - z), -.1); obstacle(x, z, 3.7);
      const bx = v.x + Math.cos(a + .2) * (d - 3), bz = v.z + Math.sin(a + .2) * (d - 3); if (i % 2) { pose(tonneau, bx, bz, a); obstacle(bx, bz, .8); }
    }
    pose(feu, v.x, v.z); obstacle(v.x, v.z, .9); FEUX.push({ x: v.x, y: hauteur(v.x, v.z) + .3, z: v.z });
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + .8; pose(lampe, v.x + Math.cos(a) * 11, v.z + Math.sin(a) * 11, a); }
  }
  // Fonderie de Halme : four et cloche inachevée
  pose(fusion(cyl(1.3, 2, 4.4, 8, '#8a6a55', 0, 2.2, 0), cyl(.8, 1.1, 2.4, 8, '#6d5344', 0, 5.4, 0), box(1.2, 1.2, .5, '#ff9a4d', 0, 1, 1.7)), 15, 409, -2.2); obstacle(15, 409, 2);
  pose(fusion(box(1.2, .7, .5, '#4c5157', 0, 1, 0), box(.5, .7, .4, '#6b4a32', 0, .35, 0)), 11.5, 405); obstacle(11.5, 405, .6);
  // Cloches
  const arche = { h: '#a59a86', s: '#7a5a48', e: '#e6cdb0', g: '#8b98a5' };
  for (const k in CLOCHES) {
    const c = CLOCHES[k], y = hauteur(c.x, c.z), p = arche[k];
    pose(fusion(cyl(6, 6.6, .8, 12, p, 0, .1, 0), cyl(4.8, 5.2, .5, 12, p, 0, .6, 0), ...[-1, 1].flatMap(s => [box(1.3, 6.4, 1.5, p, s * 3, 3.6, 0, 0, 0, s * .05), box(1.8, .6, 2, '#5f5a55', s * 3.1, 1.1, 0), tor(.5, .1, 6.3, '#3f8f86', s * 3, 4.3, .8)]), box(8.2, 1, 1.7, p, 0, 7, 0), box(5.4, .7, 1.4, '#3f8f86', 0, 7.8, 0), cyl(0, .5, 1.5, 5, '#c97a3f', 0, 8.9, 0)), c.x, c.z);
    obstacle(c.x - 3, c.z, .9); obstacle(c.x + 3, c.z, .9);
    const pv = new T3.Group(); pv.position.set(c.x, y + 6.5, c.z); const b = objet(CLOCHE_G(), 0, -3.4, 0); b.scale.setScalar(1.9); pv.add(b); scene.add(pv);
    const rm = new T3.MeshBasicMaterial({ color: 0x9fb7c9, transparent: true, opacity: .16, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending, fog: false });
    const ray = new T3.Mesh(new T3.CylinderGeometry(1.4, 2.4, 260, 10, 1, true), rm); ray.position.set(c.x, y + 135, c.z); scene.add(ray);
    DYN.cloches[k] = { pv, ray, rm, bal: 0 };
    for (let i = 0; i < 7; i++) { const a = i * .9 + .2, q = 17 + (i % 3) * 2, x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q; if (route(x, z) < 5) continue; pose(fusion(cyl(.6, .8, 2 + i % 4, 6, p, 0, 1 + (i % 4) / 2, 0, .06), cyl(.85, .7, .4, 6, p, 0, 2 + i % 4, 0)), x, z); obstacle(x, z, .8); }
  }
  // Carillons de la Sylve : trois pierres chantantes
  [['#58b7a6', 262, 'verte'], ['#e2a23d', 330, 'dorée'], ['#c9573f', 392, 'rouge']].forEach(([c, note, nom], i) => {
    const a = i * 2.1 + .5, x = -480 + Math.cos(a) * 12, z = -100 + Math.sin(a) * 12, m = new T3.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .25 });
    pose(fusion(cyl(.9, 1.1, .5, 6, '#7a5a48', 0, .2, 0)), x, z); const o = pose(new T3.CylinderGeometry(.35, .6, 2.8, 5), x, z, 0, 1.8, m); obstacle(x, z, .8); DYN.carillons.push({ x, z, note, nom, m, o });
  });
  // Braseros des Monts
  [[-18, 6], [16, 14], [12, -19]].forEach(([a, b]) => { const x = 30 + a, z = -440 + b; pose(fusion(cyl(.2, .5, 1.5, 6, '#4c5157', 0, .7, 0), cyl(.8, .4, .5, 8, '#5f6a78', 0, 1.6, 0)), x, z); obstacle(x, z, .5); DYN.braseros.push({ x, z, y: hauteur(x, z) + 1.8, t: 0 }); });
  // Camps des Tessons
  const tente = fusion(cyl(0, 2.4, 3.2, 5, '#7b5a66', 0, 1.6, 0), cyl(.06, .06, 4.4, 4, '#3f3230', 0, 2.2, 0), box(.05, .8, 1, '#c97a3f', 0, 4, .5)), pieu = fusion(cyl(0, .22, 2.6, 5, '#5b4438', 0, 1.2, 0, .35));
  CAMPS.forEach((c, i) => { for (let j = 0; j < 3; j++) { const a = j * 1.3 + i, x = c.x + Math.cos(a) * 9, z = c.z + Math.sin(a) * 9; pose(tente, x, z, a); obstacle(x, z, 2); } for (let j = 0; j < 9; j++) { const a = j * .35 + i + 3.4; pose(pieu, c.x + Math.cos(a) * 13, c.z + Math.sin(a) * 13, -a - 1.57); } });
  // Coffres : un par camp, puis des caches
  const caches = [[-60, 455], [60, 175], [-420, 130], [-560, -40], [470, 90], [560, -10], [120, -470], [-110, -420], [-170, 40], [190, -20]];
  const cg = fusion(box(1.3, .7, .8, '#6b4a32', 0, .35, 0), box(1.35, .12, .85, '#c97a3f', 0, .55, 0), box(.15, .72, .85, '#c97a3f', .4, .36, 0), box(.15, .72, .85, '#c97a3f', -.4, .36, 0)), cc = fusion(cyl(.42, .42, 1.3, 8, '#7d583c', 0, 0, .4, 0, 0, 1.57), box(.25, .3, .1, '#e9b06a', 0, 0, .84));
  [...CAMPS.map((c, i) => [c.x, c.z - 3, 'camp' + i]), ...caches.map(c => plan(...c))].forEach(([x, z, camp], i) => { const g = new T3.Group(); g.position.set(x, hauteur(x, z), z); g.rotation.y = i; g.add(objet(cg)); const cv = objet(cc, 0, .7, -.4); g.add(cv); scene.add(g); DYN.coffres.push({ id: i, x, z, camp, cv }); });
  // Fleurs lunaires
  const lt = fusion(cyl(.03, .04, .8, 4, '#5f8a5a', 0, .4, 0)), lf = new T3.IcosahedronGeometry(.17, 0), lm = lueur('#c9f4ff');
  [[-40, 340], [55, 330], [-95, 400], [110, 420], [-60, 260], [90, 250], [-190, 260], [-240, 110], [-330, -40], [-420, 60]].forEach(([x, z], i) => { const g = new T3.Group(); g.position.set(x, hauteur(x, z), z); for (let j = 0; j < 4; j++) { const a = j * 1.6, t = objet(lt, Math.cos(a) * .3, 0, Math.sin(a) * .3), b = new T3.Mesh(lf, lm); b.position.set(Math.cos(a) * .3, .85, Math.sin(a) * .3); g.add(t, b); } scene.add(g); DYN.lunaires.push({ id: i, x, z, g }); });
  // Stèles
  [[-105, 290], [-290, 20], [430, 55], [-120, -330]].map(c => plan(...c)).forEach(([x, z], i) => { pose(fusion(box(1.7, 3.4, .5, '#5d7c78', 0, 1.6, 0, -.06), box(2.3, .4, 1.1, '#6d6a66', 0, .1, 0), ...[0, 1, 2, 3].map(k => box(1 - k * .14, .1, .1, '#e9b06a', 0, 2.6 - k * .45, .24 + k * .02))), x, z, Math.atan2(-x, -z)); obstacle(x, z, 1); DYN.steles.push({ id: i, x, z }); });
  // Citadelle engloutie : clocher brisé au centre du lac
  const y0 = 7, pi = '#58636c', p2 = '#6f7b83';
  const tour = [cyl(9, 11, 26, 8, pi, 0, 12, 0), cyl(9.8, 9, 2, 8, p2, 0, 25, 0), cyl(6, 7.6, 22, 8, pi, 0, 36, 0), cyl(7, 6, 1.6, 8, p2, 0, 47, 0), box(4.6, 8, 2, '#1d2a30', 0, 4, 10.3)];
  for (let i = 0; i < 8; i++) { const a = i * .785; if (i !== 2 && i !== 3) tour.push(box(1.6, 12 - i % 3 * 2, 1.6, p2, Math.cos(a) * 5.6, 53 - i % 3, Math.sin(a) * 5.6)); tour.push(box(1.6, 24, 2, p2, Math.cos(a) * 10.6, 11, Math.sin(a) * 10.6, 0, -a)); }
  tour.push(cyl(.5, 6.6, 15, 8, '#3d6f6b', 1.4, 65, 0, 0, 0, -.12));
  scene.add(objet(fusion(tour), 0, y0 - 1, -31)); obstacle(0, -31, 11.5);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + .26, x = Math.cos(a) * 33, z = Math.sin(a) * 33; if (z < -20) continue; const h = 4 + (i * 7 % 5) * 1.6; scene.add(objet(fusion(cyl(1, 1.2, h, 7, p2, 0, h / 2, 0), cyl(1.5, 1.1, .8, 7, pi, 0, h, 0)), x, hauteur(x, z) - .2, z)); obstacle(x, z, 1.2); }
  // Pont de lumière
  const pt = []; for (let i = 0; i < 26; i++) pt.push(box(6 + (i % 3) * .4, .4, 3.3, i % 2 ? '#e9b06a' : '#d99a57', 0, 0, 42 + i * 4)); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) pt.push(cyl(.14, .22, 1.6, 5, '#3f8f86', s * 3, .9, 44 + i * 12), sph(.28, 1, '#ffe2a8', s * 3, 1.9, 44 + i * 12));
  DYN.pont = objet(fusion(pt), 0, 0, 0, 0, new T3.MeshLambertMaterial({ vertexColors: true, emissive: '#7a4a1c', emissiveIntensity: .6 })); DYN.pont.visible = false; scene.add(DYN.pont);
}
const PONT = { z0: 40, z1: 145, a: 7, b: hauteur(0, 145) };
const hPont = z => lerp(PONT.a, PONT.b, clamp((z - PONT.z0) / (PONT.z1 - PONT.z0), 0, 1)) + .15 + Math.sin(clamp((z - 40) / 105, 0, 1) * Math.PI) * 3;
/* Niveau du sol, pont compris */
function sol(x, z) { const h = hauteur(x, z); return DYN.pont?.visible && Math.abs(x) < 3.4 && z > PONT.z0 && z < PONT.z1 ? Math.max(h, hPont(z)) : h; }
function poserPont() { const p = DYN.pont.geometry.attributes.position; if (!DYN.pont.userData.ok) { for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - .2 + hPont(p.getZ(i))); p.needsUpdate = true; DYN.pont.geometry.computeVertexNormals(); DYN.pont.geometry.computeBoundingSphere(); DYN.pont.userData.ok = 1; } DYN.pont.visible = true; }

/* ---------- Personnages ---------- */
function humain(o) {
  const g = new T3.Group(), P = {}; const m = MAT.clone(); const mk = (geo, x, y, z, par = g) => { const q = objet(geo, x, y, z, 0, m); par.add(q); return q; };
  P.corps = mk(fusion(cyl(.24, .38, .95, 8, o.habit, 0, .35, 0), cyl(.29, .29, .1, 8, o.cuir || '#5a3d2b', 0, .16, 0), box(.5, .16, .34, o.habit, 0, .74, 0), cyl(.12, .2, .16, 7, o.echarpe || o.habit, 0, .86, 0), ...(o.tablier ? [box(.4, .7, .08, o.tablier, 0, .1, .33, -.1)] : [])), 0, .85, 0);
  P.tete = new T3.Group(); P.tete.position.set(0, .98, 0); P.corps.add(P.tete);
  const t = [sph(.21, 1, o.peau, 0, .16, 0, 0, 0, 0, 1, 1.1, 1), box(.05, .07, .06, o.peau, 0, .14, .21), box(.045, .05, .03, '#22282b', .08, .2, .19), box(.045, .05, .03, '#22282b', -.08, .2, .19), sph(.235, 1, o.cheveux, 0, .23, -.045, 0, 0, 0, 1, .95, .95)];
  if (o.tresse) t.push(cyl(.07, .05, .5, 6, o.cheveux, 0, -.02, -.24, .25), sph(.06, 1, '#c97a3f', 0, -.27, -.3));
  if (o.barbe) t.push(cyl(.17, .04, .34, 6, o.cheveux, 0, -.03, .13));
  if (o.chapeau) t.push(cyl(.42, .46, .06, 10, o.chapeau, 0, .34, 0), cyl(.17, .24, .26, 8, o.chapeau, 0, .48, 0));
  mk(fusion(t), 0, 0, 0, P.tete);
  for (const s of [-1, 1]) {
    const j = new T3.Group(); j.position.set(s * .14, .85, 0); g.add(j); mk(fusion(cyl(.11, .09, .6, 6, o.bas, 0, -.3, 0), box(.17, .22, .3, o.cuir || '#5a3d2b', 0, -.74, .05), cyl(.1, .1, .3, 6, o.cuir || '#5a3d2b', 0, -.58, 0)), 0, 0, 0, j); P[s < 0 ? 'jg' : 'jd'] = j;
    const b = new T3.Group(); b.position.set(s * .31, .72, 0); P.corps.add(b); mk(fusion(cyl(.09, .075, .52, 6, o.habit, 0, -.24, 0), sph(.085, 1, o.peau, 0, -.55, 0)), 0, 0, 0, b); P[s < 0 ? 'bg' : 'bd'] = b;
  }
  g.userData = { P, m }; return g;
}
function marcher(g, ph, amp) { const P = g.userData.P, s = Math.sin(ph) * amp; P.jg.rotation.x = s; P.jd.rotation.x = -s; P.bg.rotation.x = -s * .8; if (!g.userData.frappe) { P.bd.rotation.x = s * .8; P.bd.rotation.z = 0; } P.corps.position.y = .85 + Math.abs(Math.cos(ph)) * .05 * amp; P.corps.rotation.x = amp * .12; }

function quadrupede(o) {
  const g = new T3.Group(), m = MAT.clone(), P = {}; const mk = (geo, par, x = 0, y = 0, z = 0) => { const q = objet(geo, x, y, z, 0, m); par.add(q); return q; };
  P.corps = new T3.Group(); P.corps.position.y = o.h; g.add(P.corps); mk(fusion(o.corps), P.corps);
  P.tete = new T3.Group(); P.tete.position.set(0, o.ty, o.tz); P.corps.add(P.tete); mk(fusion(o.tete), P.tete);
  P.p = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const j = new T3.Group(); j.position.set(a * o.lx, o.h - .1, b * o.lz); g.add(j); mk(fusion(o.patte), j); return j; });
  g.userData = { P, m, h: o.h }; return g;
}
function galoper(g, ph, amp) { const P = g.userData.P; P.p.forEach((j, i) => j.rotation.x = Math.sin(ph + [0, .6, 3.4, 4][i]) * amp); P.corps.position.y = g.userData.h + Math.sin(ph * 2) * .06 * amp; P.corps.rotation.x = Math.sin(ph) * .06 * amp; }
const faireBelier = () => quadrupede({ h: 1.35, ty: .45, tz: 1.05, lx: .34, lz: .7,
  corps: [sph(.72, 1, '#efe5d2', 0, .1, 0, 0, 0, 0, .85, .85, 1.45), sph(.5, 1, '#f8f1e2', 0, .25, .75), box(.8, .14, .8, '#2f6d69', 0, .72, -.1), box(.95, .5, .5, '#c97a3f', 0, .42, -.1), sph(.18, 1, '#f8f1e2', 0, .3, -1.1)],
  tete: [box(.34, .42, .6, '#6b5345', 0, .25, .25, .35), box(.26, .22, .25, '#57433a', 0, .02, .5), ...[-1, 1].flatMap(s => [tor(.28, .1, 5, '#d9a765', s * .32, .3, 0, 0, 1.4 + s * .2, 0), box(.05, .07, .06, '#ffd98a', s * .18, .32, .42)]), cyl(.06, .09, .14, 6, '#e9b06a', 0, -.25, .25)],
  patte: [cyl(.13, .09, 1.05, 6, '#6b5345', 0, -.5, 0), box(.2, .16, .24, '#3a2e29', 0, -1.13, .03)] });
const faireLoup = () => quadrupede({ h: .85, ty: .22, tz: .75, lx: .22, lz: .5,
  corps: [sph(.42, 0, '#5b6c7d', 0, .05, 0, 0, 0, 0, .8, .85, 1.7), cyl(0, .3, .8, 5, '#8fa5b5', 0, .4, .1, -.7), cyl(0, .22, .7, 5, '#8fa5b5', 0, .33, -.4, -.8), cyl(0, .16, 1, 5, '#a9c0cc', 0, .15, -1, -1.9)],
  tete: [cyl(.1, .27, .7, 5, '#4d5d6d', 0, .05, .25, 1.57), box(.08, .06, .06, '#ffb45e', .13, .17, .25), box(.08, .06, .06, '#ffb45e', -.13, .17, .25), cyl(0, .1, .35, 4, '#4d5d6d', .15, .32, -.02), cyl(0, .1, .35, 4, '#4d5d6d', -.15, .32, -.02)],
  patte: [cyl(.09, .05, .75, 5, '#4d5d6d', 0, -.35, 0)] });
function faireTesson(sel) {
  const g = new T3.Group(), m = MAT.clone(), P = {}, a = sel ? '#f3e6d8' : '#a5654a', b = sel ? '#dcb79e' : '#7d4a3a', l = sel ? '#ff8f6b' : '#7fe0d0', mk = (geo, par, x = 0, y = 0, z = 0) => { const q = objet(geo, x, y, z, 0, m); par.add(q); return q; };
  P.corps = new T3.Group(); P.corps.position.y = .95; g.add(P.corps);
  mk(fusion(sph(.28, 0, l, 0, .4, 0), box(.75, .4, .5, a, 0, .72, 0, .1, .1, .06), box(.6, .34, .45, b, .04, .3, 0, -.05, .3, -.08), box(.45, .26, .36, a, 0, 0, 0, 0, .2, .05), box(.35, .3, .35, b, .5, .9, 0, .4, .2, .5), box(.3, .25, .3, a, -.5, .88, 0, .3, 0, -.5)), P.corps);
  P.tete = new T3.Group(); P.tete.position.set(0, 1.08, .06); P.corps.add(P.tete); mk(fusion(cyl(.3, .16, .5, 5, sel ? '#fff' : '#d8b38c', 0, .18, 0), box(.1, .1, .1, l, .1, .22, .24), box(.1, .05, .1, l, -.1, .2, .24), cyl(0, .12, .4, 4, b, .18, .55, 0, 0, 0, -.3)), P.tete);
  for (const s of [-1, 1]) { const j = new T3.Group(); j.position.set(s * .2, .85, 0); g.add(j); mk(fusion(box(.24, .36, .26, b, 0, -.2, 0, 0, .2), box(.3, .4, .34, a, 0, -.62, .03)), j); P[s < 0 ? 'jg' : 'jd'] = j; const r = new T3.Group(); r.position.set(s * .52, .8, 0); P.corps.add(r); mk(fusion(box(.2, .4, .2, b, 0, -.25, 0), box(.26, .5, .28, a, 0, -.7, .04), ...(s > 0 ? [cyl(.03, .16, 1, 4, '#4c5157', 0, -.95, .5, 1.57)] : [])), r); P[s < 0 ? 'bg' : 'bd'] = r; }
  g.userData = { P, m }; return g;
}
function faireGuetteur() {
  const g = new T3.Group(), m = MAT.clone(), P = {}; P.corps = new T3.Group(); P.corps.position.y = 1.7; g.add(P.corps);
  P.corps.add(objet(fusion(tourne([[0, -.7], [.25, -.6], [.5, -.1], [.42, .3], [.2, .5], [.34, .7]], 9, '#5d7c78'), sph(.24, 1, '#d6a4ff', 0, .55, 0), sph(.1, 0, '#d6a4ff', 0, 0, .46), tor(.7, .04, 6.3, '#c97a3f', 0, .1, 0, 1.4)), 0, 0, 0, 0, m));
  g.userData = { P, m }; return g;
}
function faireCarillonneur() {
  const g = new T3.Group(), m = MAT.clone(), P = {}, mk = (geo, par, x = 0, y = 0, z = 0) => { const q = objet(geo, x, y, z, 0, m); par.add(q); return q; };
  P.corps = new T3.Group(); P.corps.position.y = 1.2; g.add(P.corps);
  mk(fusion(tourne([[2.5, 0], [2.1, .5], [1.6, 1.6], [1.4, 3], [1, 3.9], [.4, 4.2], [0, 4.2]], 12, '#3f6f6b'), piece(new T3.TorusGeometry(2.15, .14, 5, 18), '#c97a3f', 0, .5, 0, 1.57), piece(new T3.TorusGeometry(1.5, .1, 5, 18), '#c97a3f', 0, 2.6, 0, 1.57), box(.12, 1.6, .2, '#ffcf8a', .5, 1.6, 1.52, -.25, .3, .2), box(.12, 1, .2, '#ffcf8a', .1, 1.1, 1.72, -.3, 0, -.3), sph(.5, 1, '#2a3a3d', 0, -.4, 0)), P.corps);
  P.tete = new T3.Group(); P.tete.position.set(0, 4.3, .2); P.corps.add(P.tete); mk(fusion(sph(.7, 1, '#d9cbb0', 0, .4, 0, 0, 0, 0, .85, 1.2, .8), box(.2, .1, .2, '#1d2a30', .23, .55, .52), box(.2, .1, .2, '#1d2a30', -.23, .55, .52), box(.5, .12, .16, '#c97a3f', 0, .1, .55), ...[-2, -1, 0, 1, 2].map(i => cyl(.05, .1, 1.3, 5, '#c97a3f', i * .28, 1.6 - Math.abs(i) * .12, -.1, 0, 0, -i * .22))), P.tete);
  for (const s of [-1, 1]) { const r = new T3.Group(); r.position.set(s * 1.5, 3.2, 0); P.corps.add(r); mk(fusion(sph(.55, 1, '#c97a3f'), cyl(.28, .24, 1.9, 7, '#2f4b4e', 0, -1, 0), cyl(.3, .42, 1.7, 7, '#3f6f6b', 0, -2.6, .1), sph(.6, 1, '#c97a3f', 0, -3.6, .1)), r); P[s < 0 ? 'bg' : 'bd'] = r; }
  g.userData = { P, m }; return g;
}

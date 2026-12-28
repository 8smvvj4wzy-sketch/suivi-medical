/* Les Cloches d'Orvane — le jeu : joueur, combats, quêtes, sons, interface. */
{
const $ = i => document.getElementById(i), PI = Math.PI, V3 = THREE.Vector3;
const TACT = matchMedia('(pointer:coarse)').matches, DOUX = matchMedia('(prefers-reduced-motion:reduce)').matches;
const angle = a => { a = (a + PI) % (2 * PI); return (a < 0 ? a + 2 * PI : a) - PI; };
const rnd = Math.random, SAUV = 'orvane-1';

/* ---------- État sauvegardé ---------- */
const neuf = () => ({ x: 4, z: 404, cy: 0, pv: 100, pvm: 100, ecl: 0, pot: 3, potm: 3, arme: 0, arm: 0, cl: {}, nets: {}, cof: {}, fl: {}, st: {}, q: {}, vu: {}, reg: {}, bel: false, fin: false, h: .32, sp: [4, 404] });
let S = neuf(), mode = 'titre';
const sauver = () => { if (mode === 'titre') return; S.x = J.p.x; S.z = J.p.z; S.cy = cam.y; try { localStorage.setItem(SAUV, JSON.stringify(S)); } catch { } };
const nbCl = () => Object.keys(S.cl).length, nb = o => Object.keys(o).length;

/* ---------- Rendu ---------- */
const rend = new THREE.WebGLRenderer({ canvas: $('vue'), antialias: !TACT, powerPreference: 'high-performance' });
let ratio = Math.min(devicePixelRatio || 1, TACT ? 1.3 : 1.6);
rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.PerspectiveCamera(62, 1, .2, 1600);
const taille = () => { const w = innerWidth, h = innerHeight; rend.setPixelRatio(ratio); rend.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
addEventListener('resize', taille); taille();
const sol_ = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0xffffff, 0x887766, .6), torche = new THREE.PointLight(0xffa050, 0, 22, 1.6);
sol_.castShadow = true; sol_.shadow.mapSize.setScalar(TACT ? 1024 : 2048); Object.assign(sol_.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 320 }); sol_.shadow.bias = -.0006; sol_.shadow.normalBias = .12;
scene.add(sol_, sol_.target, hemi, torche);

/* ---------- Son (tout est synthétisé) ---------- */
let AC, out, vent, muet = false;
function son() {
  if (AC) return AC.resume(); try { AC = new (window.AudioContext || webkitAudioContext)(); } catch { return; }
  out = AC.createGain(); out.gain.value = .5; const cp = AC.createDynamicsCompressor(); out.connect(cp); cp.connect(AC.destination);
  const b = AC.createBuffer(1, AC.sampleRate * 3, AC.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = (l = l * .96 + (rnd() * 2 - 1) * .04) * 5;
  const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500; vent = AC.createGain(); vent.gain.value = .05; s.connect(f); f.connect(vent); vent.connect(out); s.start();
}
function ton(f, d, v, type = 'sine', t = 0, f2) { if (!AC) return; const n = AC.currentTime + t, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .008); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(out); o.start(n); o.stop(n + d); }
function souffle(d, v, fr, q = 1) { if (!AC) return; const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (rnd() * 2 - 1) * (1 - i / a.length) ** 2; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q; g.gain.value = v; s.connect(f); f.connect(g); g.connect(out); s.start(); }
const cloche = (f, v = .25, d = 5) => [[.5, 1, 1], [1, .8, .8], [1.19, .55, .6], [1.5, .35, .5], [2, .5, .4], [2.74, .25, .25], [3.76, .15, .15]].forEach(([r, a, l]) => ton(f * r, d * l, v * a));
let tMus = 3; const MODES = { h: [0, 2, 4, 7, 9, 12], s: [0, 2, 3, 7, 9, 10], e: [0, 1, 5, 7, 8, 12], g: [0, 3, 5, 7, 10, 12], c: [0, 1, 6, 7, 11] };
function musique(dt, combat) {
  if (!AC || (tMus -= dt) > 0) return; const m = MODES[J.reg] || MODES.h, base = 146.8;
  if (combat) { ton(62, .3, .35, 'sine', 0, 38); ton(62, .25, .2, 'sine', .24, 40); if (rnd() < .6) ton(base * 2 ** (m[rnd() * m.length | 0] / 12), .5, .07, 'triangle', .12); tMus = .72; return; }
  const n = 2 + (rnd() * 3 | 0); for (let i = 0; i < n; i++) { const f = base * 2 ** (m[rnd() * m.length | 0] / 12) * (rnd() < .4 ? 2 : 1); ton(f, 2.6, .07, 'triangle', i * .42); ton(f * 2, 1.4, .02, 'sine', i * .42); }
  ton(base / 2, 6, .06, 'sine'); ton(base * .75, 6, .035, 'sine'); tMus = 4 + rnd() * 5;
}

/* ---------- Particules ---------- */
const NP = 260, parts = Array.from({ length: NP }, () => ({ v: 0 })), pMesh = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.13), new THREE.MeshBasicMaterial(), NP); pMesh.frustumCulled = false; pMesh.setColorAt(0, new THREE.Color(1, 1, 1)); let ip = 0; const m4 = new THREE.Matrix4(), col = new THREE.Color();
function gerbe(x, y, z, n, c, f = 4, up = 3, g = 9, t = 1) { for (let i = 0; i < n; i++) { const p = parts[ip], a = rnd() * 6.28, q = rnd() * f; Object.assign(p, { x, y, z, vx: Math.cos(a) * q, vy: rnd() * up, vz: Math.sin(a) * q, v: .4 + rnd() * .6, g, t }); pMesh.setColorAt(ip, col.set(c)); ip = (ip + 1) % NP; } pMesh.instanceColor.needsUpdate = true; }
function majParts(dt) { parts.forEach((p, i) => { if (p.v > 0) { p.v -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } const s = Math.max(p.v, 0) * 1.4 * (p.t || 1); m4.makeRotationY(p.v * 9); m4.scale(new V3(s, s, s)); m4.setPosition(p.x || 0, p.y || 0, p.z || 0); pMesh.setMatrixAt(i, m4); }); pMesh.instanceMatrix.needsUpdate = true; }
const ondes = []; function onde(x, y, z, max, vit, c, deg = 0) { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, side: 2, depthWrite: false })); m.position.set(x, y + .35, z); scene.add(m); ondes.push({ m, r: .5, max, vit, deg, x, z }); }
function majOndes(dt) { for (let i = ondes.length; i--;) { const o = ondes[i], a = o.r; o.r += o.vit * dt; o.m.scale.set(o.r, 1, o.r); o.m.material.opacity = 1 - o.r / o.max; const d = dist2(J.p.x, J.p.z, o.x, o.z); if (o.deg && d > a - .5 && d < o.r + .3 && J.p.y - sol(J.p.x, J.p.z) < .7) { blesser(o.deg, o.x, o.z); o.deg = 0; } if (o.r > o.max) { scene.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); ondes.splice(i, 1); } } }

/* ---------- Joueur ---------- */
const J = { p: new V3(4, 10, 404), vy: 0, cap: PI, ph: 0, sol: true, en: 100, rz: 0, att: -1, atT: 0, file: 0, esq: 0, inv: 0, saut: 0, monte: false, reg: '', poussee: new V3(), rec: 0, dep: 0 };
const cam = { y: 0, p: .28, d: 7, sec: 0 };
let heros, marteau, echarpe = [], belier, mBelier;
function faireHeros() {
  heros = humain({ habit: '#2b7a78', bas: '#4a3a4e', peau: '#c98d63', cheveux: '#f1e9da', tresse: 1, echarpe: '#eb8a45', cuir: '#5b3a28' });
  marteau = objet(fusion(cyl(.035, .045, 1.25, 6, '#5b3a28', 0, .3, 0), cyl(.17, .17, .5, 8, '#c97a3f', 0, .92, 0, PI / 2), cyl(.2, .2, .1, 8, '#ffcf8a', 0, .92, .24, PI / 2), cyl(.2, .2, .1, 8, '#ffcf8a', 0, .92, -.24, PI / 2))); marteau.position.set(0, -.55, .05); marteau.rotation.x = 1.35; heros.userData.P.bd.add(marteau);
  let par = heros.userData.P.corps; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(i ? 0 : .08, i ? -.3 : .88, i ? 0 : -.17); g.add(objet(fusion(box(.2 - i * .02, .32, .045, i === 3 ? '#ffcf8a' : '#eb8a45', 0, -.15, 0)))); par.add(g); echarpe.push(g); par = g; }
  scene.add(heros); belier = faireBelier(); belier.visible = false; scene.add(belier);
}

/* ---------- Ennemis ---------- */
const TYPES = {
  loup: { f: faireLoup, pv: 30, vit: 8, deg: 10, por: 2.3, arme: .42, pause: 1.3, ray: .6, h: 1.7, ecl: 4, c: '#a9c0cc' },
  tesson: { f: faireTesson, pv: 48, vit: 4.2, deg: 15, por: 2.6, arme: .65, pause: 1.1, ray: .6, h: 2.8, ecl: 6, c: '#c97a5a' },
  guetteur: { f: faireGuetteur, pv: 32, vit: 3.4, deg: 12, por: 17, arme: .9, pause: 1.9, ray: .5, h: 3, ecl: 7, c: '#d6a4ff', tir: 1 },
  colosse: { f: () => { const g = faireTesson(1); g.scale.setScalar(2.7); return g; }, pv: 340, vit: 3.6, deg: 26, por: 5, arme: .95, pause: 1.3, ray: 1.7, h: 7, ecl: 50, c: '#fff', nom: 'Colosse de sel', gros: 1 },
  boss: { f: faireCarillonneur, pv: 1150, vit: 3.8, deg: 24, por: 6.2, arme: .9, pause: 1.1, ray: 2.3, h: 8, ecl: 200, c: '#8fd0bf', nom: 'Le Carillonneur muet', gros: 1 }
};
const E = [], TIRS = [], ZONES = [];
CAMPS.forEach((c, i) => ZONES.push({ id: 'camp' + i, x: c.x, z: c.z, r: 60, t: i % 2 ? ['tesson', 'tesson', 'guetteur', 'tesson'] : ['tesson', 'tesson', 'loup', 'loup', 'guetteur'].slice(0, i ? 5 : 3), garde: 1 }));
ZONES.push({ id: 'gh', x: 170, z: 300, r: 60, t: ['tesson', 'tesson', 'tesson', 'loup'], garde: 1 }, { id: 'ge', x: 505, z: -70, r: 60, t: ['colosse'], garde: 1 }, { id: 'meute', x: -62, z: 352, r: 48, t: ['loup', 'loup', 'loup'], garde: 1, si: () => S.q.tam === 1 });
[[80, 210], [-130, 240], [-60, 180], [-240, 240], [-400, -160], [-560, -180], [-300, -30], [-470, 40], [260, 90], [450, 130], [560, 60], [380, -90], [240, -170], [120, -330], [-130, -360], [-30, -510], [130, -500], [-200, -250]].forEach(([x, z], i) => ZONES.push({ id: 'z' + i, x, z, r: 72, t: [['loup', 'loup'], ['tesson', 'tesson'], ['guetteur', 'tesson'], ['loup', 'loup', 'loup']][i % 4], repos: 0 }));
function creer(type, x, z, zone, niv) {
  const T = TYPES[type], g = T.f(), pv = T.pv * (T.gros ? 1 : niv); g.position.set(x, sol(x, z), z); scene.add(g);
  const e = { type, T, g, x, z, y: g.position.y, x0: x, z0: z, pv, pvm: pv, zone, deg: T.deg * (T.gros ? 1 : .7 + niv * .3), et: 'garde', t: rnd() * 2, cap: rnd() * 6, ph: 0, flash: 0, rx: 0, rz: 0, nb: 0 }; E.push(e); return e;
}
function oter(e) { scene.remove(e.g); e.g.userData.m.dispose(); const i = E.indexOf(e); if (i >= 0) E.splice(i, 1); }
function majZones(dt) {
  for (const z of ZONES) {
    if (z.repos > 0) z.repos -= dt; const d = dist2(J.p.x, J.p.z, z.x, z.z);
    if (!z.la && d < z.r + 25 && !S.nets[z.id] && !(z.repos > 0) && (!z.si || z.si())) { z.la = 1; const niv = REGIONS[regionEn(z.x, z.z)].niv; z.l = z.t.map((t, i) => { const a = i * 2.2 + 1; return creer(t, z.x + Math.cos(a) * 6, z.z + Math.sin(a) * 6 + (t === 'colosse' ? 8 : 0), z, niv); }); }
    else if (z.la && d > z.r + 75) { z.l.forEach(e => E.includes(e) && oter(e)); z.la = 0; }
    else if (z.la && z.l.every(e => e.pv <= 0)) { z.la = 0; if (z.garde) { S.nets[z.id] = 1; dire(z.id === 'gh' || z.id === 'ge' ? 'La cloche est libre. Fais-la sonner !' : z.id === 'meute' ? 'Les brumeloups sont partis. Retourne voir Tamsin.' : 'Camp libéré : le coffre s’ouvre.'); if (z.id === 'meute') S.q.tam = 2; ton(392, .8, .15, 'triangle'); ton(587, 1.2, .15, 'triangle', .15); sauver(); } else z.repos = 150; }
  }
}
function toucher(e, deg, recul = 5) {
  if (e.pv <= 0 || e.et === 'entree') return; e.pv -= deg; e.flash = .13; const d = dist2(e.x, e.z, J.p.x, J.p.z) || 1, k = e.T.gros ? .1 : 1; e.rx += (e.x - J.p.x) / d * recul * k; e.rz += (e.z - J.p.z) / d * recul * k;
  gerbe(e.x, e.y + e.T.h * .5, e.z, 9, e.T.c, 5, 5); souffle(.12, .5, 700); ton(150 + rnd() * 40, .18, .3, 'triangle', 0, 60); ton(1250, .25, .05);
  if (e.et === 'garde') e.et = 'chasse'; if (!e.T.gros && e.et !== 'frappe') { e.et = 'sonne'; e.t = .32; }
  if (e.pv <= 0) { e.et = 'mort'; e.t = .9; S.ecl += e.T.ecl; J.rz = Math.min(100, J.rz + 12); gerbe(e.x, e.y + 1, e.z, 26, e.T.c, 6, 7); gerbe(e.x, e.y + 1, e.z, 6, '#ffcf8a', 3, 8); ton(200, .5, .2, 'sawtooth', 0, 50); if (e.type === 'boss') victoire(); }
}
function blesser(d, x, z) {
  if (J.inv > 0 || J.esq > 0 || mode !== 'jeu') return; d = d * (1 - S.arm * .13); S.pv -= d; J.inv = .7; J.rec = 6; secousse(.35); $('coup').style.opacity = .7; ton(110, .3, .4, 'sawtooth', 0, 55); souffle(.2, .5, 300);
  const q = dist2(J.p.x, J.p.z, x, z) || 1; J.poussee.set((J.p.x - x) / q * 8, 0, (J.p.z - z) / q * 8); if (J.monte) descendre(); if (S.pv <= 0) mourir();
}
const secousse = a => { if (!DOUX) cam.sec = Math.max(cam.sec, a); };
function tirer(e, da = 0) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(e.T.gros ? .5 : .28, 1), lueur(e.T.gros ? '#ffcf8a' : '#d6a4ff')); const y = e.y + (e.T.gros ? 3 : 2), dx = J.p.x - e.x, dz = J.p.z - e.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz) + da, v = 13; m.position.set(e.x + Math.sin(a) * e.T.ray, y, e.z + Math.cos(a) * e.T.ray); scene.add(m); TIRS.push({ m, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: (J.p.y + 1 - y) / (d / v), t: 3, deg: e.deg }); ton(520, .3, .12, 'sine', 0, 220); }
function majTirs(dt) { for (let i = TIRS.length; i--;) { const t = TIRS[i], p = t.m.position; p.x += t.vx * dt; p.y += t.vy * dt; p.z += t.vz * dt; t.t -= dt; let fin = t.t < 0 || p.y < sol(p.x, p.z); if (Math.hypot(p.x - J.p.x, p.y - J.p.y - 1, p.z - J.p.z) < .9 && J.esq <= 0) { blesser(t.deg, p.x, p.z); fin = true; } if (fin) { gerbe(p.x, p.y, p.z, 5, '#d6a4ff', 2, 2); scene.remove(t.m); t.m.geometry.dispose(); t.m.material.dispose(); TIRS.splice(i, 1); } } }
function majEnnemi(e, dt) {
  const T = e.T, P = e.g.userData.P, dx = J.p.x - e.x, dz = J.p.z - e.z, d = Math.hypot(dx, dz), vers = Math.atan2(dx, dz); let v = 0; e.t -= dt; e.flash -= dt; e.g.userData.m.emissive.setHex(e.flash > 0 ? 0xffffff : e.et === 'arme' ? 0x8a2a10 : 0); e.g.userData.m.emissiveIntensity = e.flash > 0 ? .8 : e.et === 'arme' ? .5 + .5 * Math.sin(e.t * 25) : 0;
  const tourner = q => e.cap += angle(vers - e.cap) * Math.min(1, q * dt);
  if (e.et === 'mort') { e.g.scale.multiplyScalar(1 - dt * 2.5); e.g.position.y -= dt * 1.2; if (e.t < 0) oter(e); return; }
  const loin = dist2(e.x, e.z, e.x0, e.z0);
  switch (e.et) {
    case 'garde': if (e.t < 0) { e.t = 2 + rnd() * 3; e.cap2 = rnd() * 6.28; if (loin > 7) e.cap2 = Math.atan2(e.x0 - e.x, e.z0 - e.z); } if (e.t < 1.8) { e.cap += angle((e.cap2 || 0) - e.cap) * dt * 3; v = T.vit * .25; } if (d < (T.gros ? 24 : 17) && Math.abs(J.p.y - e.y) < 12) { e.et = 'chasse'; e.t = .4; if (e.type === 'loup') ton(330, .6, .1, 'sawtooth', 0, 160); } break;
    case 'chasse': tourner(6); if (loin > 55) { e.et = 'retour'; break; } if (T.tir) v = d > 13 ? T.vit : d < 7 ? -T.vit : 0; else v = d > T.por * .8 ? T.vit : 0; if (d < T.por && e.t < 0) { e.et = 'arme'; e.nb++; e.att = T.gros ? choix(e, d) : 0; e.t = T.arme * (e.att === 2 ? 1.3 : 1); } else if (T.gros && e.t < -3.5) { e.et = 'arme'; e.nb++; e.att = choix(e, 99); e.t = T.arme; } break;
    case 'arme': tourner(e.type === 'loup' ? 5 : 3); if (e.t < 0) { e.et = 'frappe'; e.t = .28; frapper(e, d); } break;
    case 'frappe': if (e.type === 'loup') v = 13; if (e.t < 0) { e.et = 'chasse'; e.t = T.pause * (.7 + rnd() * .6) * (T.gros && e.pv < e.pvm / 2 ? .6 : 1); } break;
    case 'sonne': if (e.t < 0) { e.et = 'chasse'; e.t = .35; } break;
    case 'retour': e.cap = Math.atan2(e.x0 - e.x, e.z0 - e.z); v = T.vit * 1.2; if (loin < 4) { e.et = 'garde'; e.pv = e.pvm; } break;
    case 'entree': if (e.t < 0) { e.et = 'chasse'; e.t = .6; } break;
  }
  const p = { x: e.x + (Math.sin(e.cap) * v + e.rx) * dt, z: e.z + (Math.cos(e.cap) * v + e.rz) * dt }; const am = Math.exp(-6 * dt); e.rx *= am; e.rz *= am;
  if (!T.gros) for (const o of E) if (o !== e && o.pv > 0) { const a = p.x - o.x, b = p.z - o.z, q = Math.hypot(a, b), m = T.ray + o.T.ray; if (q < m && q > .01) { p.x += a / q * (m - q) * .5; p.z += b / q * (m - q) * .5; } }
  pousser(p, T.ray); if (hauteur(p.x, p.z) > .2) { e.x = p.x; e.z = p.z; } if (e.type === 'boss' && Math.hypot(e.x, e.z) > 30) { const q = 30 / Math.hypot(e.x, e.z); e.x *= q; e.z *= q; }
  e.y = sol(e.x, e.z); e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.cap; e.ph += Math.abs(v) * dt * (e.type === 'loup' ? 1.6 : T.gros ? 1 : 2.4);
  const amp = Math.min(1, Math.abs(v) / 4), arm = e.et === 'arme' ? 1 : 0, fr = e.et === 'frappe' ? 1 : 0, k = Math.min(1, dt * 14);
  if (e.type === 'loup') { galoper(e.g, e.ph, amp * .8); P.corps.rotation.x += arm * .25 - fr * .3; }
  else if (T.tir) { P.corps.position.y = 1.7 + Math.sin(tps * 2 + e.x) * .2; P.corps.rotation.z = Math.sin(tps * 1.4) * .1; P.corps.rotation.x = -arm * .4 + fr * .4; }
  else if (e.type === 'boss') { P.corps.position.y = 1.2 + Math.abs(Math.sin(e.ph)) * .3; P.corps.rotation.z = Math.sin(e.ph) * .07; const c = arm ? (e.att === 1 ? -.6 : -2.7) : fr ? .5 : Math.sin(tps) * .1; P.bd.rotation.x += (c - P.bd.rotation.x) * k; P.bg.rotation.x += ((e.att === 0 && (arm || fr) ? 0 : c) - P.bg.rotation.x) * k; P.bd.rotation.z = arm && e.att === 1 ? 1 : .12; P.bg.rotation.z = -P.bd.rotation.z; }
  else { const s = Math.sin(e.ph) * amp * .7; P.jg.rotation.x = s; P.jd.rotation.x = -s; P.bg.rotation.x = -s; const c = arm ? -2.6 : fr ? .7 : s; P.bd.rotation.x += (c - P.bd.rotation.x) * k; P.corps.rotation.x = arm * -.18 + fr * .3; if (e.att === 2) P.bg.rotation.x = P.bd.rotation.x; }
}
const choix = (e, d) => e.type === 'colosse' ? (d > 7 || e.nb % 3 === 0 ? 2 : 0) : d > 12 ? (e.nb % 2 ? 1 : 2) : [0, 2, 0, 1, e.pv < e.pvm * .6 ? 3 : 0][e.nb % 5];
function frapper(e, d) {
  const T = e.T; if (T.tir) return tirer(e); const face = Math.abs(angle(Math.atan2(J.p.x - e.x, J.p.z - e.z) - e.cap)) < 1.1;
  if (T.gros) {
    secousse(.4); const y = e.y;
    if (e.att === 2) { onde(e.x, y, e.z, 26, 13, '#ffcf8a', e.deg * .8); if (e.type === 'boss' && e.pv < e.pvm / 2) setTimeout(() => e.pv > 0 && mode === 'jeu' && onde(e.x, y, e.z, 26, 13, '#8fd0bf', e.deg * .8), 650); cloche(98, .3, 2.5); return; }
    if (e.att === 1) { const n = e.pv < e.pvm / 2 ? 3 : 2; for (let i = -n; i <= n; i++) tirer(e, i * .24); return; }
    if (e.att === 3) { if (E.length < 5) for (const s of [-1, 1]) { const m = creer(s > 0 ? 'tesson' : 'loup', e.x + s * 6, e.z + 3, null, 1.3); m.et = 'chasse'; gerbe(m.x, m.y + 1, m.z, 14, '#8fd0bf'); } cloche(131, .2, 2); return; }
    gerbe(e.x + Math.sin(e.cap) * 3.5, y + .3, e.z + Math.cos(e.cap) * 3.5, 16, '#c9bda6', 5, 5); souffle(.3, .9, 140);
  } else souffle(.15, .2, 900);
  if (d < T.por + .6 && face && Math.abs(J.p.y - e.y) < 3) blesser(e.deg, e.x, e.z);
}

/* ---------- Actions du joueur ---------- */
function attaquer() {
  if (J.monte) return descendre(); if (J.nage || J.esq > 0) return; if (J.att >= 0) { J.file = 1; return; }
  J.att = J.dern > tps - .5 ? (J.combo + 1) % 3 : 0; J.combo = J.att; J.atT = 0; J.fait = 0; heros.userData.frappe = 1; let b = null, bd = 6;
  for (const e of E) if (e.pv > 0) { const d = dist2(e.x, e.z, J.p.x, J.p.z) - e.T.ray; if (d < bd) { bd = d; b = e; } } if (b) J.cap = Math.atan2(b.x - J.p.x, b.z - J.p.z); else if (!J.bouge) J.cap = cam.y + PI; souffle(.18, .22, 500 + J.att * 200);
}
function impact() {
  const lourd = J.att === 2, por = lourd ? 3.4 : 2.9; let t = 0;
  for (const e of [...E]) { const d = dist2(e.x, e.z, J.p.x, J.p.z) - e.T.ray, a = Math.abs(angle(Math.atan2(e.x - J.p.x, e.z - J.p.z) - J.cap)); if (d < por && (a < 1.25 || d < .6) && Math.abs(e.y - J.p.y) < 3) { toucher(e, 13 * (1 + S.arme * .35) * (S.cl.g ? 1.4 : 1) * (lourd ? 1.8 : 1), lourd ? 12 : 6); t = 1; } }
  if (t) { gel = lourd ? .08 : .045; J.rz = Math.min(100, J.rz + 7); secousse(lourd ? .22 : .1); } if (lourd) { const x = J.p.x + Math.sin(J.cap) * 1.8, z = J.p.z + Math.cos(J.cap) * 1.8; gerbe(x, sol(x, z) + .2, z, 10, S.cl.g ? '#ff9a4d' : '#c9bda6', 4, 3); ton(80, .25, .4, 'sine', 0, 40); }
}
function resonance() { if (!S.cl.h) return dire('Réveille la Cloche des Moissons pour apprendre la Résonance.'); if (J.rz < 40) return dire('Résonance trop faible : frappe des ennemis pour la charger.'); J.rz -= 40; onde(J.p.x, J.p.y, J.p.z, 9, 22, '#ffcf8a'); cloche(196, .3, 2.5); secousse(.25); J.inv = Math.max(J.inv, .4); for (const e of [...E]) if (dist2(e.x, e.z, J.p.x, J.p.z) < 9 + e.T.ray) toucher(e, 24 * (1 + S.arme * .35), 20); }
function potion() { if (S.pot < 1) return dire('Plus de potion. Repose-toi près d’un feu de village.'); if (S.pv >= S.pvm) return dire('Ta vie est déjà pleine.'); S.pot--; S.pv = Math.min(S.pvm, S.pv + 55); gerbe(J.p.x, J.p.y + 1, J.p.z, 14, '#8fd0bf', 1.5, 4, -1); ton(440, .3, .12, 'sine', 0, 880); }
function descendre() { J.monte = false; mBelier = 14; }
function monter() { if (J.monte) return descendre(); if (!S.bel) return dire('Tu n’as pas encore de monture. Tamsin, la bergère de Halme, peut t’aider.'); if (J.nage || Math.hypot(J.p.x, J.p.z) < 60) return dire('Brindille refuse de venir ici.'); J.monte = true; belier.visible = true; ton(230, .5, .15, 'sawtooth', 0, 190); }
function sauter() { if (J.sol || J.nage) { J.vy = J.monte ? 10.5 : 9; J.sol = false; J.saut = 1; souffle(.1, .15, 400); } else if (J.saut === 1 && S.cl.s && !J.monte) { J.vy = 8.6; J.saut = 2; gerbe(J.p.x, J.p.y, J.p.z, 9, '#cf7533', 2, 1); ton(500, .2, .08, 'sine', 0, 800); } }
function esquiver() { if (J.monte || J.nage || J.esq > 0 || J.en < 18 || !J.sol) return; J.en -= 18; J.esq = .38; J.att = -1; heros.userData.frappe = 0; if (J.bouge) J.cap = J.dirA; souffle(.2, .2, 350); }
function majJoueur(dt) {
  let ix = (T.KeyD ? 1 : 0) - (T.KeyA ? 1 : 0) + joy.x, iz = (T.KeyW ? 1 : 0) - (T.KeyS ? 1 : 0) - joy.y; const l = Math.min(1, Math.hypot(ix, iz)); J.bouge = l > .1;
  if (T.ArrowLeft) cam.y += dt * 2; if (T.ArrowRight) cam.y -= dt * 2; if (T.ArrowUp) cam.p -= dt; if (T.ArrowDown) cam.p += dt;
  if (J.bouge) J.dirA = Math.atan2(-Math.sin(cam.y) * iz + Math.cos(cam.y) * ix, -Math.cos(cam.y) * iz - Math.sin(cam.y) * ix);
  const court = J.bouge && (T.ShiftLeft || T.ShiftRight || Math.hypot(joy.x, joy.y) > .92) && !J.epuise; let v = 0;
  if (J.bouge) { v = l * (J.monte ? (court ? 21 : 13) : J.nage ? 3.8 : court ? 10 : 6); J.cap += angle(J.dirA - J.cap) * Math.min(1, dt * (J.monte ? 5 : 13)); }
  if (court && !J.monte) { J.en -= dt * 13; if (J.en <= 0) J.epuise = 1; } else J.en = Math.min(100, J.en + dt * 24); if (J.en > 30) J.epuise = 0; J.en = Math.max(0, J.en);
  if (J.att >= 0) { v *= .25; J.atT += dt; const D = [.36, .36, .56][J.att], F = [.15, .15, .3][J.att]; if (J.atT < F) v += 2.5; if (!J.fait && J.atT >= F) { J.fait = 1; impact(); } if (J.atT >= D) { J.att = -1; J.dern = tps; heros.userData.frappe = 0; if (J.file) { J.file = 0; attaquer(); } } }
  let dir = J.cap; if (J.esq > 0) { J.esq -= dt; v = 14; }
  const p = { x: J.p.x, z: J.p.z }; v *= J.monte || J.esq > 0 || J.att >= 0 || !J.bouge ? 1 : .85 + .15 * Math.cos(angle(J.dirA - J.cap));
  if (v > .1) { const a = .8, hh = (sol(p.x + Math.sin(dir) * a, p.z + Math.cos(dir) * a) - sol(p.x, p.z)) / a; if (hh > .55 && J.p.y - sol(p.x, p.z) < .6) v *= clamp(1 - (hh - .55) * (J.monte ? .7 : 1.1), .06, 1); }
  p.x += (Math.sin(dir) * v + J.poussee.x) * dt; p.z += (Math.cos(dir) * v + J.poussee.z) * dt; J.poussee.multiplyScalar(Math.exp(-7 * dt)); pousser(p, J.monte ? .8 : .4);
  for (const e of E) if (e.pv > 0) { const a = p.x - e.x, b = p.z - e.z, q = Math.hypot(a, b), m = e.T.ray + .4; if (q < m && q > .01 && J.esq <= 0) { p.x = e.x + a / q * m; p.z = e.z + b / q * m; } }
  const rc = Math.hypot(p.x, p.z); if (rc > 680) { p.x *= 680 / rc; p.z *= 680 / rc; dire('Les courants te ramènent vers l’île.', 1); }
  if (rc < 78 && nbCl() < 4) { p.x *= 78 / (rc || 1); p.z *= 78 / (rc || 1); dire('La brume du lac te repousse. Il faut réveiller les quatre cloches.', 1); }
  J.p.x = p.x; J.p.z = p.z; const h = sol(p.x, p.z), eau = h < -1.1; J.vy -= 25 * dt; J.p.y += J.vy * dt; J.nage = false;
  if (eau && J.p.y < -1) { J.p.y = -1.05 + Math.sin(tps * 2) * .06; if (J.vy < 0) J.vy = 0; J.nage = true; J.sol = false; J.saut = 0; if (J.monte) descendre(); }
  else if (J.p.y <= h || (J.sol && J.vy <= 0 && J.p.y - h < .7)) { if (!J.sol && J.vy < -9) { gerbe(p.x, h, p.z, 6, '#c9bda6', 2, 1.5); ton(90, .12, .2, 'sine', 0, 50); } J.p.y = h; J.vy = 0; J.sol = true; J.saut = 0; } else J.sol = false;
  J.inv -= dt; J.rec -= dt; if (S.cl.e && J.rec < 0) S.pv = Math.min(S.pvm, S.pv + dt * 2.5);
  // pas
  const av = J.ph; J.ph += v * dt * (J.monte ? .75 : 1.45); if (J.sol && v > 1 && Math.floor(av / PI) !== Math.floor(J.ph / PI)) souffle(.06, J.monte ? .16 : .07, J.reg === 'g' ? 1800 : 500);
  // animation
  const P = heros.userData.P, k = Math.min(1, dt * 16); heros.visible = J.inv <= 0 || J.esq > 0 || Math.sin(tps * 40) > -.4;
  if (J.monte) { belier.position.copy(J.p); belier.rotation.y = J.cap; galoper(belier, J.ph, Math.min(.75, v / 14)); heros.position.set(J.p.x, J.p.y + belier.userData.P.corps.position.y - .15, J.p.z); heros.rotation.set(0, J.cap, 0); P.jg.rotation.set(-.9, 0, -.7); P.jd.rotation.set(-.9, 0, .7); P.bg.rotation.x = P.bd.rotation.x = -.7; P.corps.rotation.x = .1; }
  else {
    heros.position.copy(J.p); heros.rotation.set(0, J.cap, 0); P.jg.rotation.z = P.jd.rotation.z = 0; marcher(heros, J.ph, Math.min(1, v / 8));
    if (J.nage) { P.corps.rotation.x = 1; P.bg.rotation.x = -2 + Math.sin(tps * 5); P.bd.rotation.x = -2 - Math.sin(tps * 5); P.jg.rotation.x = Math.sin(tps * 7) * .5; } else if (!J.sol) { P.jg.rotation.x = -.7; P.jd.rotation.x = .4; P.bg.rotation.x = -.8; }
    P.corps.rotation.y = 0; if (J.att >= 0) { const f = J.atT / [.36, .36, .56][J.att], w = f < .4 ? f / .4 : 1 - (f - .4) / .6; if (J.att < 2) { const s = J.att ? -1 : 1; P.bd.rotation.x = -1.5; P.bd.rotation.z = lerp(1.2, -.9, clamp(f * 1.9, 0, 1)) * s; P.corps.rotation.y = lerp(-.9, .9, clamp(f * 1.9, 0, 1)) * s; } else { P.bd.rotation.x = f < .45 ? lerp(-.5, -3.2, f / .45) : lerp(-3.2, .1, clamp((f - .45) * 6, 0, 1)); P.bd.rotation.z = 0; P.corps.rotation.x = f < .45 ? -.2 : .45 * w + .1; } }
    if (J.esq > 0) { heros.rotation.order = 'YXZ'; heros.rotation.x = (1 - J.esq / .38) * PI * 2; heros.position.y += .5 * Math.sin((1 - J.esq / .38) * PI); }
    if (mBelier > 0) { mBelier -= dt; if (mBelier <= 0) belier.visible = false; galoper(belier, 0, 0); belier.position.y = Math.max(-1.2, sol(belier.position.x, belier.position.z)); }
  }
  echarpe.forEach((g, i) => { const c = (i ? .12 : .35) + Math.min(1, v / 12) * (i ? .1 : .95) + Math.sin(tps * 6 - i) * .1; g.rotation.x += (c - g.rotation.x) * k; g.rotation.z = Math.sin(tps * 4 - i * .8) * .1; });
}

/* ---------- Interface ---------- */
const file = {}; function dire(t, doux) { if (file[t] > tps - (doux ? 5 : 1.5)) return; file[t] = tps; const d = document.createElement('div'); d.textContent = t; $('msg').append(d); while ($('msg').children.length > 4) $('msg').firstChild.remove(); setTimeout(() => d.remove(), 5200); }
let tl; function annoncer(t, s = '') { const l = $('lieu'); l.textContent = t; if (s) { const q = document.createElement('small'); q.textContent = s; l.append(q); } l.style.opacity = 1; clearTimeout(tl); tl = setTimeout(() => l.style.opacity = 0, 3600); }
const libre = () => { if (document.pointerLockElement) document.exitPointerLock(); for (const k in T) T[k] = 0; joy.x = joy.y = 0; };
const capturer = () => { if (TACT) return; try { $('vue').requestPointerLock()?.catch?.(() => { }); } catch { } };
const bouton = (t, f, c) => { const b = document.createElement('button'); b.textContent = t; if (c) b.className = c; b.onclick = f; return b; };
function parler(nom, lignes, choix) {
  mode = 'dialogue'; libre(); let i = 0; const D = $('dia'); D.hidden = false; $('inter').hidden = true; D.querySelector('h3').textContent = nom;
  const fin = f => { D.hidden = true; mode = 'jeu'; f?.(); capturer(); majHud(); };
  const aff = () => { D.querySelector('p').textContent = lignes[i]; const z = D.querySelector('.lig'); z.replaceChildren(); ton(300 + nom.length * 14, .08, .06, 'triangle'); if (i < lignes.length - 1) z.append(bouton('Continuer', () => { i++; aff(); }, 'pr')); else for (const [t, f] of choix || [['Au revoir', null]]) z.append(bouton(t, () => fin(f), z.children.length ? '' : 'pr')); z.firstChild.focus(); }; aff();
}
function panneau(t, paras, bts) { libre(); $('pp').hidden = false; $('pp').querySelector('h2').textContent = t; $('ptxt').replaceChildren(...paras.map(x => { const p = document.createElement('p'); p.textContent = x; return p; })); $('pbt').replaceChildren(...bts.map(([a, f], i) => bouton(a, () => { $('pp').hidden = true; f(); }, i ? '' : 'pr'))); $('pbt').firstChild.focus(); }
const reprendre = () => { mode = 'jeu'; $('pp').hidden = $('pcarte').hidden = true; capturer(); };
function pause() { mode = 'pause'; sauver(); panneau('Pause', ['La partie est sauvegardée dans ce navigateur.', `Éclats : ${S.ecl}. Coffres : ${nb(S.cof)} sur ${DYN.coffres.length}. Stèles lues : ${nb(S.st)} sur 4. Camps libérés : ${CAMPS.filter((_, i) => S.nets['camp' + i]).length} sur ${CAMPS.length}.`], [['Reprendre', reprendre], [muet ? 'Remettre le son' : 'Couper le son', () => { muet = !muet; if (out) out.gain.value = muet ? 0 : .5; pause(); }], ['Revenir au dernier feu', () => { ressusciter(); }]]); }
function mourir() { mode = 'mort'; S.pv = 0; ton(220, 2, .25, 'sawtooth', 0, 40); cloche(82, .3, 5); setTimeout(() => panneau('La brume t’emporte', ['Quelqu’un te traîne jusqu’au feu le plus proche. Tu as perdu un cinquième de tes éclats.'], [['Se relever', () => { S.ecl = Math.floor(S.ecl * .8); ressusciter(); }]]), 900); }
function ressusciter() { S.pv = S.pvm; S.pot = Math.max(S.pot, 1); aller(S.sp[0], S.sp[1]); reprendre(); }
function aller(x, z) { J.p.set(x, sol(x, z) + .1, z); J.vy = 0; J.monte = false; belier.visible = false; J.att = -1; J.poussee.set(0, 0, 0); heros.userData.frappe = 0; J.inv = 1; [...E].forEach(oter); ZONES.forEach(q => q.la = 0); boss = null; $('boss').hidden = true; hp0.x = 1e9; cam.init = 0; }
function repos(v) { S.pv = S.pvm; S.pot = S.potm; S.sp = [v.x + 3, v.z + 4]; S.h = .28; sauver(); dire('Repos au coin du feu : vie et potions restaurées, partie sauvegardée.'); [0, 4, 7].forEach((n, i) => ton(294 * 2 ** (n / 12), 1.5, .1, 'triangle', i * .2)); }

/* ---------- Quêtes et personnages ---------- */
const objectif = () => S.fin ? ['Orvane respire', 'Explore librement l’île.'] : !S.q.mae ? ['Le dernier apprenti', 'Parle à la doyenne Maëlis, près du feu de Halme.'] : nbCl() === 4 ? ['Le Lac Muet', 'Traverse le pont de lumière et affronte le Carillonneur.'] : S.cl.h ? ['Réveiller les cloches', `Encore ${4 - nbCl()} à réveiller, dans l’ordre de ton choix.`] : ['Réveiller les cloches', 'Libère la Cloche des Moissons, à l’est de Halme.'];
function reperes() {
  const r = []; if (S.fin) return r; if (!S.q.mae) r.push([-5, 398, 'q', 'Maëlis']); else if (nbCl() === 4) r.push([0, 0, 'q', 'Citadelle']); else for (const k in CLOCHES) if (!S.cl[k] && (S.cl.h || k === 'h')) r.push([CLOCHES[k].x, CLOCHES[k].z, 'q', CLOCHES[k].nom]);
  if (S.q.tam === 1) r.push([-62, 352, 's', 'Brumeloups']); if (S.q.tam === 2) r.push([-13, 383, 's', 'Tamsin']); if (S.q.odi === 1 && nb(S.fl) >= 5) r.push([12, 385, 's', 'Odile']); return r;
}
const PNJ = [
  { nom: 'Maëlis, doyenne', x: -5, z: 398, o: { habit: '#7a3f4d', bas: '#3b2f35', peau: '#e0b48f', cheveux: '#d9d4cb', tresse: 1, echarpe: '#e9d8b4' }, f() {
    if (S.fin) return parler(this.nom, ['Tu entends ? Quatre voix, et plus une ombre sur le lac. La fonderie est à toi, maintenant.']); if (nbCl() === 4) return parler(this.nom, ['Le pont s’est rallumé au nord. Repose-toi avant de partir : ses ondes de choc se sautent, ses coups s’esquivent.']);
    if (S.q.mae) return parler(this.nom, [S.cl.h ? 'La brume recule ! Va à l’ouest dans la Sylve, à l’est vers les Salines, ou au nord dans les Monts. Les Monts sont les plus rudes.' : 'La Cloche des Moissons est sur la colline, à l’est. Suis le chemin de terre.']);
    parler(this.nom, ['Iwen ! Te voilà debout. Ce matin encore, la brume a pris une ferme. Plus personne ne se rappelle le nom de ceux qui y vivaient.', 'Tant que les quatre cloches chantaient, Orvane se souvenait d’elle-même. Puis le Carillonneur a voulu garder leurs voix pour lui seul, au fond de sa citadelle.', 'Tu es le dernier à savoir frapper le bronze. Réveille les cloches, et le chemin du lac s’ouvrira.'], [['J’irai les réveiller toutes.', () => { S.q.mae = 1; annoncer('Réveiller les cloches', 'Première étape : la colline, à l’est'); sauver(); }]]); } },
  { nom: 'Corvin, forgeron', x: 9, z: 402, o: { habit: '#5a4a3d', bas: '#2f3336', peau: '#8f5f43', cheveux: '#2d2320', barbe: 1, tablier: '#8a5a38' }, f() {
    const pa = [30, 75, 140, 220][S.arme], pr = [40, 100, 180][S.arm], c = []; if (pa) c.push([`Renforcer le marteau : ${pa} éclats`, () => achat(pa, () => { S.arme++; dire(`Marteau renforcé (niveau ${S.arme}).`); })]); if (pr) c.push([`Doubler ton manteau : ${pr} éclats`, () => achat(pr, () => { S.arm++; dire(`Manteau renforcé (niveau ${S.arm}).`); })]); c.push(['Plus tard', null]);
    parler(this.nom, [pa || pr ? `Des éclats de bronze ? Donne, je les refonds. Tu en as ${S.ecl}.` : 'Je n’ai plus rien à t’apprendre. Ce marteau est mon plus bel ouvrage.'], c); } },
  { nom: 'Odile, herboriste', x: 12, z: 385, o: { habit: '#7f8f45', bas: '#4b4030', peau: '#d9a77f', cheveux: '#a5532f', chapeau: '#d9b96a' }, f() {
    if (S.q.odi === 2) return parler(this.nom, ['Tes flacons sont solides ? N’oublie pas de les remplir aux feux des villages.']); if (S.q.odi === 1) return nb(S.fl) >= 5 ? parler(this.nom, ['Cinq lunaires, et encore fraîches ! Voilà deux flacons de plus.'], [['Merci, Odile.', () => { S.q.odi = 2; S.potm += 2; S.pot = S.potm; dire('Tu portes désormais 5 potions.'); sauver(); }]]) : parler(this.nom, [`Tu as ${nb(S.fl)} lunaires sur 5. Elles brillent la nuit, dans les prés et à l’orée de la Sylve.`]);
    parler(this.nom, ['Mes remèdes tiennent avec trois fois rien. Il me faudrait cinq fleurs lunaires. Elles luisent en bleu pâle, tu ne peux pas les manquer.'], [['Je t’en rapporterai.', () => { S.q.odi = 1; dire('Nouvelle quête : cinq fleurs lunaires.'); }], ['Pas maintenant.', null]]); } },
  { nom: 'Tamsin, bergère', x: -13, z: 383, o: { habit: '#c9853f', bas: '#4a5a5d', peau: '#6f4630', cheveux: '#1f1a1a', tresse: 1, chapeau: '#8a5f3b' }, f() {
    if (S.bel) return parler(this.nom, ['Brindille t’aime bien. Appelle-la avec V, elle viendra de n’importe où. Ou presque.']); if (S.q.tam === 2) return parler(this.nom, ['Plus un hurlement ! Tiens, Brindille n’obéit à personne, mais elle te suit des yeux depuis ce matin.'], [['Monter Brindille', () => { S.bel = true; S.q.tam = 3; annoncer('Brindille', 'Touche V pour appeler ta monture'); monter(); sauver(); }]]);
    if (S.q.tam === 1) return parler(this.nom, ['Les brumeloups rôdent au nord-ouest, juste derrière les maisons.']); parler(this.nom, ['Trois brumeloups tournent autour de mon troupeau. Chasse-les, et je te confie ma meilleure bélière.'], [['Je m’en occupe.', () => { S.q.tam = 1; dire('Nouvelle quête : chasse les trois brumeloups.'); }], ['Une autre fois.', null]]); } },
  { nom: 'Ysolt, gardienne des bois', x: -354, z: 31, o: { habit: '#7d3b2a', bas: '#3b2f28', peau: '#caa07c', cheveux: '#3a2a22', echarpe: '#e0a03a', chapeau: '#5b3b30' }, f() { parler(this.nom, S.cl.s ? ['Les géants roux ont retrouvé leurs feuilles. Écoute comme ils craquent de joie.'] : ['La Cloche des Racines ne s’ouvre qu’à ceux qui écoutent. Touche-la : elle te chantera quatre notes.', 'Refais ensuite la mélodie sur les trois pierres colorées, dans le même ordre. Regarde bien leur lueur.']); } },
  { nom: 'Anoush, érudite', x: 371, z: 51, o: { habit: '#e6dcc8', bas: '#8a5f4b', peau: '#a8714d', cheveux: '#33262a', echarpe: '#2f6d69' }, f() {
    if (nb(S.st) >= 4 && !S.q.ano) return parler(this.nom, ['Les quatre stèles ! Alors c’est vrai : le Carillonneur était fondeur, comme toi. Prends ceci, tu l’as mérité.'], [['Merci, Anoush.', () => { S.q.ano = 1; S.ecl += 150; S.pvm += 25; S.pv = S.pvm; dire('150 éclats, et 25 points de vie de plus.'); sauver(); }]]);
    parler(this.nom, [S.cl.e ? 'Le sel chante de nouveau sous les pas.' : 'Un colosse de sel garde la cloche. Quand il lève les deux bras, saute : le sol va trembler.', S.q.ano ? 'Je recopie encore tes stèles. Quelle histoire !' : `Je cherche quatre stèles, une par contrée. Tu en as lu ${nb(S.st)}.`]); } },
  { nom: 'Harro, guide', x: -54, z: -294, o: { habit: '#5d7387', bas: '#3a3f4a', peau: '#e3b795', cheveux: '#c9803f', barbe: 1, echarpe: '#b5463a' }, f() { parler(this.nom, S.cl.g ? ['On voit la mer depuis le col, ce matin. Je l’avais oubliée.'] : ['La Cloche des Neiges est gelée jusqu’au cœur. Trois braseros l’entourent.', 'Allume-les tous avant que le premier s’éteigne. Tu auras vingt-cinq secondes, alors cours !']); } }
];
function achat(p, f) { if (S.ecl < p) return dire(`Il te manque ${p - S.ecl} éclats.`); S.ecl -= p; f(); cloche(523, .12, 1.5); sauver(); }
const STELES = ['« Il était le meilleur fondeur d’Orvane. Il fit quatre cloches, et pleura en les donnant. »', '« On lui avait dit : ton œuvre appartient à ceux qui l’entendent. Il n’écouta pas. »', '« Il bâtit une tour au milieu du lac, pour y garder tous les échos du monde. »', '« Une voix que l’on enferme devient silence. Le silence, à son tour, l’a enfermé. »'];
let melodie = null, suite = [], seqT = 0; const allumer = c => { c.l = .55; ton(c.note, 1.6, .22, 'triangle'); ton(c.note * 2.74, .8, .05); };
function chanter() { melodie ||= [0, 0, 0, 0].map(() => rnd() * 3 | 0); suite = []; seqT = tps + 3.6; melodie.forEach((n, i) => setTimeout(() => allumer(DYN.carillons[n]), 500 + i * 750)); }
function carillon(i) { if (S.cl.s) return allumer(DYN.carillons[i]); if (!melodie) return dire('Touche d’abord la cloche pour entendre sa mélodie.'); if (tps < seqT) return; allumer(DYN.carillons[i]); suite.push(i); if (melodie[suite.length - 1] !== i) { suite = []; dire('Fausse note ! La brume s’agite. Réécoute la cloche.'); ton(98, 1, .3, 'sawtooth'); if (E.length < 4) for (const s of [-1, 1]) creer('loup', -480 + s * 14, -86, null, 1.2).et = 'chasse'; } else if (suite.length === 4) { S.nets.mel = 1; setTimeout(() => sonner('s'), 700); } else dire(`Note juste : ${suite.length} sur 4.`); }
function brasero(b) { if (b.t > 0) return; b.t = 25; souffle(.5, .5, 600); const n = DYN.braseros.filter(q => q.t > 0).length; if (n === 3) { DYN.braseros.forEach(q => q.t = 1e9); S.nets.feu = 1; dire('La glace cède : la cloche peut sonner.'); sauver(); } else dire(`Brasero allumé : ${n} sur 3. Vite !`); }
function toucherCloche(k) { if (S.cl[k]) { DYN.cloches[k].bal = 1; return cloche(CLOCHES[k].note, .3, 6); } if (k === 'h' && !S.nets.gh || k === 'e' && !S.nets.ge) return dire('Des ennemis étouffent encore la cloche.'); if (k === 's' && !S.nets.mel) return chanter(); if (k === 'g' && !S.nets.feu) return dire('La cloche est gelée. Allume les trois braseros.'); sonner(k); }
function sonner(k) {
  if (S.cl[k]) return; const c = CLOCHES[k]; S.cl[k] = 1; S.pvm += 25; S.pv = S.pvm; J.rz = 100; DYN.cloches[k].bal = 1.4; cloche(c.note, .4, 9); cloche(c.note / 2, .3, 9); secousse(.4); for (let i = 0; i < 3; i++) setTimeout(() => onde(c.x, hauteur(c.x, c.z) + i, c.z, 70, 30, '#ffcf8a'), i * 350); S.sp = [c.x, c.z + 9]; annoncer(c.nom, 'La brume se lève'); setTimeout(() => dire(`Don reçu : ${c.don}. ${c.effet}`), 1500);
  if (nbCl() === 4) { poserPont(); setTimeout(() => { annoncer('Le pont de lumière', 'Le chemin du Lac Muet est ouvert'); Object.values(CLOCHES).forEach((q, i) => setTimeout(() => cloche(q.note, .2, 6), i * 500)); }, 4500); } sauver();
}
function victoire() { S.fin = true; boss = null; $('boss').hidden = true; [...E].forEach(e => e.type !== 'boss' && toucher(e, 1e4)); Object.values(CLOCHES).forEach((q, i) => { setTimeout(() => cloche(q.note, .3, 8), 900 + i * 600); DYN.cloches['hseg'[i]].bal = 1.4; }); sauver(); setTimeout(() => { if (mode !== 'jeu') return; mode = 'pause'; panneau('Orvane se souvient', ['La grande cloche du Carillonneur se fend, et toutes les voix qu’elle retenait s’envolent au-dessus du lac.', 'Au matin, dans chaque village, les gens retrouvent des noms qu’ils croyaient perdus. Le tien, Iwen, sera gravé dans le bronze de la cinquième cloche.', 'Tu peux continuer à explorer l’île, ouvrir les derniers coffres et libérer les camps.'], [['Continuer l’exploration', reprendre]]); }, 5200); }
let boss = null; function majBoss() { if (!boss && !S.fin && nbCl() === 4 && Math.hypot(J.p.x, J.p.z) < 34) { boss = creer('boss', 0, -14, null, 1); boss.cap = 0; boss.et = 'entree'; boss.t = 2.4; annoncer('Le Carillonneur muet', 'Gardien des échos volés'); cloche(65, .5, 7); secousse(.6); } if (boss && Math.hypot(J.p.x, J.p.z) > 95) { [...E].forEach(oter); boss = null; $('boss').hidden = true; } }

/* Objets avec lesquels on peut agir */
const ACT = []; function batirActions() {
  PNJ.forEach(n => { n.g = humain(n.o); n.g.position.set(n.x, hauteur(n.x, n.z), n.z); scene.add(n.g); obstacle(n.x, n.z, .4); ACT.push({ x: n.x, z: n.z, r: 3, t: () => 'Parler à ' + n.nom.split(',')[0], f: () => n.f() }); });
  VILLAGES.forEach(v => ACT.push({ x: v.x, z: v.z, r: 2.8, t: () => 'Se reposer au feu', f: () => repos(v) }));
  for (const k in CLOCHES) ACT.push({ x: CLOCHES[k].x, z: CLOCHES[k].z, r: 4.5, t: () => S.cl[k] ? 'Faire sonner la cloche' : k === 's' && !S.nets.mel ? 'Écouter la cloche' : 'Réveiller la cloche', f: () => toucherCloche(k) });
  DYN.carillons.forEach((c, i) => ACT.push({ x: c.x, z: c.z, r: 2.6, t: () => `Frapper la pierre ${c.nom}`, f: () => carillon(i) }));
  DYN.braseros.forEach(b => ACT.push({ x: b.x, z: b.z, r: 2.6, si: () => b.t <= 0 && !S.cl.g, t: () => 'Allumer le brasero', f: () => brasero(b) }));
  DYN.coffres.forEach(c => ACT.push({ x: c.x, z: c.z, r: 2.4, si: () => !S.cof[c.id], t: () => c.camp && !S.nets[c.camp] ? 'Coffre scellé' : 'Ouvrir le coffre', f: () => { if (c.camp && !S.nets[c.camp]) return dire('Le sceau tient tant que le camp est gardé.'); S.cof[c.id] = 1; const n = 25 + c.id % 4 * 8; S.ecl += n; dire(`Tu trouves ${n} éclats de bronze.`); gerbe(c.x, hauteur(c.x, c.z) + 1, c.z, 22, '#ffcf8a', 3, 6); [0, 4, 7, 12].forEach((q, i) => ton(392 * 2 ** (q / 12), .5, .12, 'triangle', i * .09)); sauver(); } }));
  DYN.lunaires.forEach(l => ACT.push({ x: l.x, z: l.z, r: 2.2, si: () => !S.fl[l.id], t: () => 'Cueillir les lunaires', f: () => { S.fl[l.id] = 1; dire(`Fleurs lunaires : ${nb(S.fl)}${S.q.odi === 1 ? ' sur 5' : ''}.`); ton(784, .6, .1); ton(988, .8, .1, 'sine', .1); sauver(); } }));
  DYN.steles.forEach(s => ACT.push({ x: s.x, z: s.z, r: 3, t: () => 'Lire la stèle', f: () => parler('Stèle ancienne', [STELES[s.id]], [['S’en souvenir', () => { if (!S.st[s.id]) { S.st[s.id] = 1; S.ecl += 20; dire(`Stèle ${nb(S.st)} sur 4 : 20 éclats.`); sauver(); } }]]) }));
}
let proche = null; function chercher() { proche = null; let bd = 1e9; if (!J.monte) for (const a of ACT) { if (a.si && !a.si()) continue; const d = dist2(a.x, a.z, J.p.x, J.p.z); if (d < a.r && d < bd) { bd = d; proche = a; } } const b = $('inter'); b.hidden = !proche; if (proche) { const t = proche.t(); if (b.dataset.t !== t) { b.dataset.t = t; const k = document.createElement('kbd'); k.textContent = 'E'; b.replaceChildren(k, t); } } }

/* ---------- Carte ---------- */
let fond; function dessinerCarte() {
  const cv = $('cv'), c = cv.getContext('2d'), W = 900, e = W / TAILLE, q = v => (v + TAILLE / 2) * e;
  if (!fond) { fond = document.createElement('canvas'); fond.width = fond.height = 450; const f = fond.getContext('2d'), I = f.createImageData(450, 450), K = { h: [176, 184, 104], s: [204, 134, 78], e: [236, 206, 166], g: [226, 233, 234], c: [150, 160, 140] }; for (let j = 0; j < 450; j++) for (let i = 0; i < 450; i++) { const x = i / 450 * TAILLE - 700, z = j / 450 * TAILLE - 700, h = hauteur(x, z), o = (j * 450 + i) * 4; let r; if (h < 0) { const b = Math.sin(h * 1.6) > .8 && h > -14 ? 14 : 0; r = [92 + b, 146 + b, 144 + b]; } else { const s = clamp((hauteur(x - 4, z - 4) - h) * -9, -55, 45); r = K[regionEn(x, z)].map(v => v + s); if (route(x, z) < 4) r = [122, 78, 48]; if (h < 1.2) r = [90, 66, 48]; } I.data.set([...r, 255], o); } f.putImageData(I, 0, 0); }
  c.drawImage(fond, 0, 0, W, W); c.fillStyle = '#c9b98f'; for (let j = 0; j < 28; j++) for (let i = 0; i < 28; i++) if (!S.vu[i + '_' + j]) { c.beginPath(); c.arc((i + .5) * W / 28, (j + .5) * W / 28, 25, 0, 7); c.fill(); }
  c.textAlign = 'center'; const txt = (t, x, y, s, k = '#2a1c14') => { c.font = `700 ${s}px "Grenze Gotisch",serif`; c.lineWidth = 5; c.strokeStyle = '#f1e4c4d0'; c.strokeText(t, x, y); c.fillStyle = k; c.fillText(t, x, y); };
  for (const k in REGIONS) if (S.reg[k]) txt(REGIONS[k].nom, q(REGIONS[k].x), q(REGIONS[k].z) - 62, 34);
  VILLAGES.forEach(v => { if (S.reg[v.r]) { c.fillStyle = '#7a3f2a'; c.fillRect(q(v.x) - 7, q(v.z) - 6, 14, 12); c.beginPath(); c.moveTo(q(v.x) - 10, q(v.z) - 5); c.lineTo(q(v.x), q(v.z) - 16); c.lineTo(q(v.x) + 10, q(v.z) - 5); c.fill(); txt(v.nom, q(v.x), q(v.z) + 26, 22); } });
  if (S.q.mae) for (const k in CLOCHES) { const b = CLOCHES[k], x = q(b.x), y = q(b.z); c.fillStyle = S.cl[k] ? '#e07a2c' : '#4d5b66'; c.strokeStyle = '#fff4dc'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 13, y + 9); c.quadraticCurveTo(x - 8, y + 3, x - 8, y - 5); c.arc(x, y - 6, 8, PI, 0); c.quadraticCurveTo(x + 8, y + 3, x + 13, y + 9); c.closePath(); c.stroke(); c.fill(); }
  reperes().forEach(([x, z, t]) => { if (t === 's' || !S.q.mae) { c.fillStyle = '#1f7d74'; c.beginPath(); c.arc(q(x), q(z), 8, 0, 7); c.fill(); } });
  c.save(); c.translate(q(J.p.x), q(J.p.z)); c.rotate(PI - J.cap); c.fillStyle = '#c22f1f'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -15); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); c.stroke(); c.fill(); c.restore();
  $('cinfo').textContent = nbCl() ? 'Touche une cloche réveillée, en orange, pour t’y rendre aussitôt.' : 'Les cloches réveillées te permettront de voyager d’un bout à l’autre de l’île.';
}
function carte() { if (mode === 'carte') return reprendre(); mode = 'carte'; libre(); $('pcarte').hidden = false; dessinerCarte(); }
$('cfer').onclick = reprendre;
$('cv').onclick = e => { const r = $('cv').getBoundingClientRect(), s = Math.min(r.width, r.height), x = (e.clientX - r.left - (r.width - s) / 2) / s * TAILLE - 700, z = (e.clientY - r.top - (r.height - s) / 2) / s * TAILLE - 700; for (const k in CLOCHES) if (S.cl[k] && dist2(x, z, CLOCHES[k].x, CLOCHES[k].z) < 45) { if (combat()) return $('cinfo').textContent = 'Impossible de voyager en plein combat.'; aller(CLOCHES[k].x, CLOCHES[k].z + 9); cloche(CLOCHES[k].note, .2, 4); reprendre(); return; } };
const combat = () => E.some(e => e.pv > 0 && !['garde', 'retour'].includes(e.et));

/* ---------- Commandes ---------- */
if (TACT) $('aide').textContent = 'Pouce gauche : marcher, à fond pour courir. Pouce droit : regarder. Touche les invites à l’écran pour parler, ouvrir et réveiller.';
const T = {}, joy = { x: 0, y: 0 };
function touche(k) {
  if (k === 'Escape' || k === 'KeyP') { if (mode === 'jeu') pause(); else if (mode === 'pause' && !$('pp').hidden || mode === 'carte') reprendre(); return; } if (k === 'KeyM' && (mode === 'jeu' || mode === 'carte')) return carte();
  if (mode !== 'jeu') return; ({ Space: sauter, KeyJ: attaquer, KeyF: esquiver, KeyR: resonance, KeyC: potion, KeyV: monter, KeyE: () => proche?.f() })[k]?.();
}
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; if (mode === 'jeu' && /Space|Arrow|Tab/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (mode === 'jeu') T[e.code] = 1; touche(e.code); });
addEventListener('keyup', e => T[e.code] = 0); addEventListener('blur', () => { for (const k in T) T[k] = 0; });
let tenu = 0; const vue = $('vue'), regarder = (x, y, s) => { cam.y -= x * s; cam.p = clamp(cam.p + y * s, -.5, 1.25); };
vue.addEventListener('mousedown', e => { if (mode !== 'jeu' || TACT) return; tenu = 1; if (!document.pointerLockElement) capturer(); if (e.button === 0) attaquer(); else if (e.button === 2) esquiver(); });
addEventListener('mouseup', () => tenu = 0); addEventListener('mousemove', e => { if (mode === 'jeu' && !TACT && (document.pointerLockElement || tenu)) regarder(e.movementX, e.movementY, .0026); });
vue.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (mode === 'jeu') cam.d = clamp(cam.d + e.deltaY * .006, 3.5, 14); }, { passive: true });
let ver = false; document.addEventListener('pointerlockchange', () => { const l = !!document.pointerLockElement; if (ver && !l && mode === 'jeu') pause(); ver = l; });
$('inter').onclick = () => mode === 'jeu' && proche?.f();
{ let jt = null, vt = null, jx, jy, vx, vy; const N = $('joy');
  vue.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.clientX < innerWidth * .45 && jt === null) { jt = t.identifier; jx = t.clientX; jy = t.clientY; N.hidden = false; N.style.left = jx + 'px'; N.style.top = jy + 'px'; } else if (vt === null) { vt = t.identifier; vx = t.clientX; vy = t.clientY; } }, { passive: false });
  vue.addEventListener('touchmove', e => { e.preventDefault(); if (mode !== 'jeu') return; for (const t of e.changedTouches) if (t.identifier === jt) { let x = (t.clientX - jx) / 48, y = (t.clientY - jy) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; N.firstElementChild.style.transform = `translate(${x * 42}px,${y * 42}px)`; } else if (t.identifier === vt) { regarder(t.clientX - vx, t.clientY - vy, .0058); vx = t.clientX; vy = t.clientY; } }, { passive: false });
  const f = e => { for (const t of e.changedTouches) if (t.identifier === jt) { jt = null; joy.x = joy.y = 0; N.hidden = true; N.firstElementChild.style.transform = ''; } else if (t.identifier === vt) vt = null; }; vue.addEventListener('touchend', f); vue.addEventListener('touchcancel', f);
  document.querySelectorAll('#tac [data-k]').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); touche(b.dataset.k); })); }

/* ---------- Affichage tête haute ---------- */
const bandes = {}; function majHud() {
  $('bpv').style.transform = `scaleX(${clamp(S.pv / S.pvm, 0, 1)})`; $('ben').style.transform = `scaleX(${J.en / 100})`; $('brz').hidden = !S.cl.h; $('bre').style.transform = `scaleX(${J.rz / 100})`;
  const iv = `Vie ${Math.ceil(S.pv)}|Potions ${S.pot}|Éclats ${S.ecl}`; if (bandes.iv !== iv) { bandes.iv = iv; $('inv').replaceChildren(...iv.split('|').map(t => { const s = document.createElement('span'); s.textContent = t; return s; })); }
  const o = objectif(); if (bandes.o !== o.join()) { bandes.o = o.join(); const b = document.createElement('b'); b.textContent = o[0]; $('obj').replaceChildren(b, o[1]); }
  const B = $('bous'), w = B.clientWidth, l = [['N', 0, -1e5], ['S', 0, 1e5], ['E', 1e5, 0], ['O', -1e5, 0]].map(([t, x, z]) => [x, z, '', t]).concat(reperes()); let h = '<i></i>';
  for (const [x, z, c, t] of l) { const a = angle(cam.y + PI - Math.atan2(x - J.p.x, z - J.p.z)), m = 1.05; if (c || Math.abs(a) < m && !reperes().some(q => Math.abs(angle(Math.atan2(x - J.p.x, z - J.p.z) - Math.atan2(q[0] - J.p.x, q[1] - J.p.z))) < .09)) { const d = c ? Math.round(dist2(x, z, J.p.x, J.p.z)) : 0; h += `<span class="${c ? 'q ' + c : ''}" style="left:${(clamp(a / m, -.94, .94) + 1) * w / 2}px">${c ? (Math.abs(a) < .22 ? d + ' m' : '') : t}</span>`; } } B.innerHTML = h;
  const g = E.find(e => e.T.gros && e.pv > 0 && e.et !== 'garde'), bb = $('boss'); bb.hidden = !g; if (g) { bb.firstElementChild.textContent = g.T.nom; bb.querySelector('i').style.transform = `scaleX(${g.pv / g.pvm})`; }
}
const vv = new V3(); function majVies() { const z = $('vies'); let n = 0; for (const e of E) if (!e.T.gros && e.pv > 0 && e.pv < e.pvm) { vv.set(e.x, e.y + e.T.h, e.z).project(camera); if (vv.z > 1) continue; let d = z.children[n]; if (!d) { d = document.createElement('div'); d.className = 'vie'; d.append(document.createElement('i')); z.append(d); } d.hidden = false; d.style.transform = `translate(${(vv.x + 1) * innerWidth / 2}px,${(1 - vv.y) * innerHeight / 2}px)`; d.firstChild.style.width = e.pv / e.pvm * 100 + '%'; n++; } for (; n < z.children.length; n++) z.children[n].hidden = true; }

/* ---------- Lumière, brume, décor animé ---------- */
const C = h => new THREE.Color(h), CIEL = { jour: [C('#3f8fb8'), C('#cfe3dc'), C('#fff0cf')], soir: [C('#3d5a86'), C('#f0ae7c'), C('#ff9a55')], nuit: [C('#0b1c38'), C('#2b4258'), C('#6f8fb0')] }, VOILE = { h: C('#b9b7c0'), s: C('#b89a94'), e: C('#d8bfae'), g: C('#b5c3cf'), c: C('#8fa3a8') };
let brume = .002, vNuage = 0, flammes, eau; const lum = new V3();
function majAmbiance(dt, x, z) {
  const a = (S.h - .25) * 2 * PI, sy = Math.sin(a); lum.set(Math.cos(a) * .8, sy, .45).normalize(); const jour = sstep(-.12, .3, sy), soir = Math.exp(-((sy - .06) ** 2) / .035) * .9; const k = i => CIEL.nuit[i].clone().lerp(CIEL.jour[i], jour).lerp(CIEL.soir[i], soir);
  const h = k(0), b = k(1), r = regionEn(x, z), e = mode === 'titre' ? 0 : S.fin ? 0 : r === 'c' ? (nbCl() === 4 ? .35 : .8) : S.cl[r] ? 0 : r === 'h' ? .55 : 1; vNuage += (e - vNuage) * Math.min(1, dt * .6); const vo = VOILE[r].clone().multiplyScalar(.35 + .65 * jour); b.lerp(vo, vNuage * .55); h.lerp(vo, vNuage * .5);
  U.haut.value.lerp(h, dt > 1 ? 1 : Math.min(1, dt * 2)); U.bas.value.lerp(b, dt > 1 ? 1 : Math.min(1, dt * 2)); U.halo.value.copy(k(2)); U.soleil.value.copy(lum); U.nuit.value = 1 - jour; U.voile.value = vNuage * .55; brume = .0017 + vNuage * .0052; scene.fog.density = brume; scene.fog.color.copy(U.bas.value); eau.material.uniforms.brume.value = brume;
  const L = sy > -.05 ? lum : lum.clone().set(-lum.x, Math.abs(sy) + .3, .45).normalize(); sol_.color.copy(CIEL.nuit[2]).lerp(C('#fff3dc'), jour).lerp(C('#ffb37a'), soir * .7); sol_.intensity = (.42 + .5 * jour) * (1 - vNuage * .3); hemi.color.copy(U.haut.value).lerp(C('#ffffff'), .55); hemi.groundColor.set('#8a7a62'); hemi.intensity = .42 + .26 * jour;
  const px = Math.round(x / 2) * 2, pz = Math.round(z / 2) * 2, py = hauteur(px, pz); sol_.target.position.set(px, py, pz); sol_.position.set(px + L.x * 150, py + Math.max(.25, L.y) * 150, pz + L.z * 150);
  let f = FEUX.concat(DYN.braseros.filter(q => q.t > 0)); let bd = 1e9, bf; f.forEach(q => { const d = dist2(q.x, q.z, x, z); if (d < bd) { bd = d; bf = q; } }); if (bf && bd < 60) { torche.position.set(bf.x, bf.y + 1.2, bf.z); torche.intensity = (.7 + (1 - jour) * 1.3) * (.9 + .12 * Math.sin(tps * 13) + .06 * Math.sin(tps * 29)); } else torche.intensity = 0;
  flammes.forEach((m, i) => { const q = f[Math.floor(i / 3)]; m.visible = !!q && dist2(q.x, q.z, x, z) < 200; if (m.visible) { const s = i % 3; m.position.set(q.x + Math.sin(s * 2.1) * .2, q.y, q.z + Math.cos(s * 2.1) * .2); m.scale.set(1 - s * .2, 1 + Math.sin(tps * (9 + s * 3) + i) * .25, 1 - s * .2); m.rotation.y = tps * (2 + s); } });
  if (bf && bd < 40 && rnd() < dt * 7) gerbe(bf.x, bf.y + .8, bf.z, 1, '#ffb45e', .6, 3, -1.5, .5);
  if (vent) vent.gain.value = r === 'g' ? .12 : r === 'e' ? .08 : .045;
}
function majDecor(dt) {
  for (const k in DYN.cloches) { const d = DYN.cloches[k]; d.bal *= Math.exp(-dt * .22); d.pv.rotation.x = Math.sin(tps * 2.6) * d.bal * .42; d.rm.color.set(S.cl[k] ? '#ffb45e' : '#9fb7c9'); d.rm.opacity = ((S.cl[k] ? .1 : .17) + Math.sin(tps * 1.5) * .025) * sstep(8, 90, dist2(CLOCHES[k].x, CLOCHES[k].z, J.p.x, J.p.z)); }
  DYN.carillons.forEach(c => { c.l = Math.max(0, (c.l || 0) - dt); c.m.emissiveIntensity = .22 + (c.l > 0 ? 1 : 0); c.o.scale.setScalar(c.l > 0 ? 1.12 : 1); });
  DYN.braseros.forEach(b => { if (S.nets.feu) b.t = 1e9; else if (b.t > 0 && (b.t -= dt) <= 0) dire('Un brasero s’est éteint.'); });
  DYN.coffres.forEach(c => { const o = S.cof[c.id] ? -1.9 : 0; c.cv.rotation.x += (o - c.cv.rotation.x) * Math.min(1, dt * 6); }); DYN.lunaires.forEach(l => l.g.visible = !S.fl[l.id]);
  PNJ.forEach((n, i) => { const P = n.g.userData.P, d = dist2(n.x, n.z, J.p.x, J.p.z); n.g.visible = d < 160; if (!n.g.visible) return; const c = d < 9 ? Math.atan2(J.p.x - n.x, J.p.z - n.z) : Math.atan2(VILLAGES.find(v => dist2(v.x, v.z, n.x, n.z) < 40).x - n.x, .5); n.g.rotation.y += angle(c - n.g.rotation.y) * Math.min(1, dt * 4); P.corps.scale.y = 1 + Math.sin(tps * 1.8 + i) * .012; P.bg.rotation.z = -.12; P.bd.rotation.z = .12; if (i === 1 && d > 5) P.bd.rotation.x = -1.2 + Math.abs(Math.sin(tps * 3)) * 1.1; else P.bd.rotation.x = Math.sin(tps + i) * .06; });
}

/* ---------- Boucle ---------- */
let tps = 0, gel = 0, avant = 0, tS = 0, tH = 0, lent = 0, dirC = new V3(), cible = new V3();
function majCamera(dt) {
  if (mode === 'titre') { const a = tps * .025 + .5; camera.position.set(Math.sin(a) * 175, 46, Math.cos(a) * 175); camera.lookAt(Math.cos(a) * -32, 24, Math.sin(a) * 32); return; }
  cam.p = clamp(cam.p, -.5, 1.25); const d = cam.d + (J.monte ? 3 : 0) + (boss ? 3 : 0), h = J.p.y + (J.monte ? 2.8 : 1.75); if (!cam.init) { cible.set(J.p.x, h, J.p.z); cam.init = 1; } else { const k = 1 - Math.exp(-14 * dt); cible.x = J.p.x; cible.z = J.p.z; cible.y += (h - cible.y) * k; }
  const cp = Math.cos(cam.p), sp = Math.sin(cam.p); let q = d; for (let i = 1; i <= 8; i++) { const r = d * i / 8, x = cible.x + Math.sin(cam.y) * cp * r, z = cible.z + Math.cos(cam.y) * cp * r; if (Math.max(sol(x, z), 0) + .35 > cible.y + sp * r) { q = Math.max(1.6, d * (i - .6) / 8); break; } }
  cam.q = cam.q ? cam.q + (q - cam.q) * Math.min(1, dt * (q < cam.q ? 18 : 5)) : q; const x = cible.x + Math.sin(cam.y) * cp * cam.q, z = cible.z + Math.cos(cam.y) * cp * cam.q; cam.sec *= Math.exp(-7 * dt); camera.position.set(x + (rnd() - .5) * cam.sec, Math.max(cible.y + sp * cam.q, Math.max(sol(x, z), 0) + .35) + (rnd() - .5) * cam.sec, z + (rnd() - .5) * cam.sec); camera.lookAt(cible);
}
function pas(dt) {
  tps += dt; U.temps.value = tps;
  if (mode === 'jeu') {
    if (gel > 0) gel -= dt; else { majJoueur(dt); if (mode === 'jeu') { majZones(dt); majBoss(); for (const e of [...E]) majEnnemi(e, dt); majTirs(dt); } }
    S.h = (S.h + dt / 720) % 1; chercher(); musique(dt, combat()); const r = regionEn(J.p.x, J.p.z); if (r !== J.reg) { J.reg = r; if (!S.reg[r]) { S.reg[r] = 1; annoncer(REGIONS[r].nom); } }
    const ci = Math.floor((J.p.x + 700) / 50), cj = Math.floor((J.p.z + 700) / 50); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) S.vu[(ci + i) + '_' + (cj + j)] = 1; if ((tS += dt) > 10) { tS = 0; if (S.pv > 0) sauver(); }
  }
  if (mode !== 'pause' && mode !== 'carte') { majParts(dt); majOndes(dt); }
  majDecor(dt); majCamera(dt); const fx = mode === 'titre' ? camera.position.x : J.p.x, fz = mode === 'titre' ? camera.position.z : J.p.z; majAmbiance(dt, fx, fz); majHerbe(fx, fz); camera.getWorldDirection(dirC); trierSecteurs(camera.position, dirC, vNuage > .7 ? 430 : 680); eau.position.set(camera.position.x, 0, camera.position.z);
  if (mode !== 'titre') { const c = $('coup'); c.style.opacity = Math.max(S.pv < S.pvm * .25 ? .25 + Math.sin(tps * 4) * .1 : 0, c.style.opacity - dt * 1.6); majVies(); if ((tH += dt) > .06) { tH = 0; majHud(); } }
}
function boucle(t) {
  requestAnimationFrame(boucle); const br = (t - avant) / 1000; avant = t; if (br > 1) return; pas(Math.min(br, .05)); rend.render(scene, camera);
  lent = br > .03 ? lent + 1 : Math.max(0, lent - .5); if (lent > 70) { lent = 0; if (ratio > .75) { ratio *= .8; taille(); } else if (rend.shadowMap.enabled) { rend.shadowMap.enabled = false; sol_.castShadow = false; scene.traverse(o => o.material && (o.material.needsUpdate = true)); } }
}
function jouer(s) { son(); S = Object.assign(neuf(), s || {}); $('titre').hidden = true; $('hud').hidden = false; $('tac').hidden = !TACT; document.body.classList.toggle('tact', TACT); mode = 'jeu'; if (nbCl() === 4) poserPont(); else DYN.pont.visible = false; const lac = Math.hypot(S.x, S.z) < 60; aller(lac ? 0 : S.x, lac ? 150 : S.z); cam.y = S.cy; J.cap = S.cy + PI; J.reg = ''; if (S.pv <= 0) S.pv = S.pvm; vNuage = .5; capturer(); majHud(); cloche(147, .15, 4); }
function menu(repris) {
  let s = repris?.S; if (!s) try { s = JSON.parse(localStorage.getItem(SAUV)); } catch { } const m = $('menu'); m.replaceChildren(); if (s) m.append(bouton(`Continuer (${nb(s.cl || {})} cloche${nb(s.cl || {}) > 1 ? 's' : ''} sur 4)`, () => jouer(s), 'pr'), bouton('Nouvelle partie', () => { m.replaceChildren(bouton('Effacer la sauvegarde et recommencer', () => jouer(), 'pr'), bouton('Annuler', () => menu(repris))); })); else m.append(bouton('Commencer le voyage', () => jouer(), 'pr'));
}
function demarrer(repris) {
  const ETAPES = [batirCiel, batirSol, () => eau = batirEau(), batirNature, () => batirHerbe(TACT ? 6000 : 20000), batirLieux, () => { faireHeros(); batirActions(); scene.add(pMesh); const fg = new THREE.ConeGeometry(.34, 1.3, 5).translate(0, .65, 0); flammes = Array.from({ length: 21 }, (_, i) => { const m = new THREE.Mesh(fg, lueur(['#ff8a3d', '#ffb14d', '#ffe39a'][i % 3], .85)); scene.add(m); return m; }); heros.position.set(J.p.x, hauteur(J.p.x, J.p.z), J.p.z); majAmbiance(9, 0, 170); }]; let i = 0;
  const suiv = () => { if (i < ETAPES.length) { ETAPES[i++](); $('chg').textContent = `L’île sort de la brume… ${Math.round(i / ETAPES.length * 100)} %`; setTimeout(suiv, 0); } else { menu(repris); avant = performance.now(); requestAnimationFrame(boucle); } }; suiv();
}
const hot = window.claude?.hot; hot?.snapshot?.(() => { if (mode !== 'titre') { S.x = J.p.x; S.z = J.p.z; S.cy = cam.y; return { S }; } return {}; }); hot?.ready ? hot.ready(d => demarrer(d)) : demarrer(hot?.data);
addEventListener('pagehide', sauver);
window.__orvane = { get S() { return S; }, J, E, cam, T, get mode() { return mode; }, pas, aller, sonner, touche, rend: () => rend.render(scene, camera), carillon, get melodie() { return melodie; }, brasero, toucher, info: rend.info, DYN, ACT };
}

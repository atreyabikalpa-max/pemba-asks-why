// Mister Yak: sculpted body, a skirt of hanging hair strands (sway, wind, parting), a woolly undercoat, a friendly face. Local +x = forward.
import * as THREE from 'three';
import { ellipsoid, capsule, smin, noise3, mesh, rgb } from './sdf.js';
const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (i) => { const x = Math.sin(i * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const U = { uT: { value: 0 }, uWind: { value: 0 }, uPart: { value: 0 }, uPX: { value: 0 }, uLift: { value: 0 } };
function hairMat(sway = 1) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT,uWind,uPart,uPX,uLift; varying float vK;')
      .replace('#include <project_vertex>', `vK = clamp(-position.y, 0.0, 1.0); vec4 q = instanceMatrix * vec4(transformed, 1.0); vec3 r0 = instanceMatrix[3].xyz; float k = vK * vK * ${sway.toFixed(2)};
        q.x += (0.035 * sin(uT * 2.1 + r0.x * 3.0 + r0.z * 5.0) - uWind * (0.34 + 0.12 * sin(uT * 9.0 + r0.x * 5.0 + r0.y * 4.0))) * k;
        q.z += (0.02 * sin(uT * 1.7 + r0.x * 4.0) + uWind * 0.10 * sin(uT * 11.0 + r0.x * 7.0)) * k; q.y += uWind * 0.16 * k;
        if (r0.z > 0.0 && uPart > 0.0) { float dx = r0.x - uPX, g = exp(-abs(dx) * abs(dx) / 0.16) * uPart * (0.35 + 0.65 * vK) * (1.0 - smoothstep(1.38, 1.55, r0.y)); q.x += (dx < 0.0 ? -1.0 : 1.0) * 0.50 * g * ${sway.toFixed(2)}; q.z += 0.10 * g; }
        vec4 mvPosition = modelViewMatrix * q; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(0.62, 1.28, vK);'); };
  return m;
}
const strand = (w, seg = 5) => { const g = new THREE.CylinderGeometry(w, w * 0.12, 1, 5, seg, true).translate(0, -0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = -p.getY(i); p.setZ(i, p.getZ(i) * 0.6 + 0.09 * Math.sin(k * 2.6)); p.setX(i, p.getX(i) * (1 + 0.5 * Math.sin(k * 3.1)) + 0.025 * Math.sin(k * 7)); } g.computeVertexNormals(); return g; };
function strands(list, w, cols, sway) { // list: [root, dir, len]
  const m = new THREE.InstancedMesh(strand(w), hairMat(sway), list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = cols.map((x) => new THREE.Color(x));
  list.forEach(([p, d, l], i) => { const y = d.clone().negate().normalize(), out = V(p.x * 0.05, 0, p.z || 0.01).normalize(), x = y.clone().cross(out).normalize(), z = x.clone().cross(y).normalize(); Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); m.setMatrixAt(i, M.compose(p, Q, V(0.8 + rnd(i) * 0.7, l, 1))); m.setColorAt(i, c[Math.floor(rnd(i + 99) * c.length)]); });
  m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return m;
}
export const HAIR = ['#5A3322', '#6B3E28', '#4A2A1E', '#7A4A30', '#633A26'];
export function puffs(list, col = ['#FFF3DC', '#FBE6C6', '#FFFaf0']) { // list: [x,y,z,r]
  const g = new THREE.SphereGeometry(1, 18, 13), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + 0.16 * noise3(p.getX(i) * 3.2, p.getY(i) * 3.2, p.getZ(i) * 3.2) + 0.07 * noise3(p.getX(i) * 9, p.getY(i) * 9, p.getZ(i) * 9); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); } g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 1, emissive: '#FFE2B8', emissiveIntensity: 0.10 }), list.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = col.map((x) => new THREE.Color(x));
  list.forEach(([x, y, z, r], i) => { Q.setFromEuler(new THREE.Euler(i, i * 2.1, i * 0.7)); m.setMatrixAt(i, M.compose(V(x, y, z), Q, V(r, r * 0.92, r))); m.setColorAt(i, c[i % c.length]); }); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; return m;
}
export class Yak {
  constructor() {
    const g = this.group = new THREE.Group(), b = this.bodyG = new THREE.Group(); g.add(b);
    const vm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), dk = rgb('#4A2A1E');
    const body = new THREE.Mesh(mesh((p) => smin(ellipsoid(p, [0, 1.12, 0], [1.08, 0.52, 0.46]), ellipsoid(p, [0.55, 1.42, 0], [0.5, 0.42, 0.34]), 0.25), [[-1.25, 0.5, -0.6], [1.25, 1.95, 0.6]], 0.06, () => dk), vm); body.castShadow = true; b.add(body);
    // hair: draped over the back, then the long skirt
    const top = [], sk = [];
    for (let i = 0; i < 3600; i++) { const a = rnd(i) * 6.283, h = rnd(i + 3000), x = (rnd(i + 6000) * 2 - 1) * 1.06, q = Math.sqrt(Math.max(0, 1 - (x / 1.1) ** 2)), hump = 0.36 * Math.exp(-(((x - 0.55) / 0.42) ** 2)); const th = (rnd(i + 9000) - 0.5) * Math.PI * 1.35, n = V(x * 0.35, Math.cos(th), Math.sin(th) * 1.05).normalize(); const p = V(x, 1.12 + (0.52 + hump) * q * Math.cos(th), 0.46 * q * Math.sin(th)); const dn = V(0, -1, 0), d = dn.addScaledVector(n, n.y).addScaledVector(n, 0.16).add(V((rnd(i + 77) - 0.5) * 0.3 - 0.12, 0, 0)); if (Math.abs(th) < 0.35) d.z += (th < 0 ? -1 : 1) * 0.4; top.push([p, d, 0.30 + 0.24 * h]); void a; }
    for (let i = 0; i < 4600; i++) { const s = i % 2 ? 1 : -1, x = (rnd(i + 100) * 2 - 1) * 1.12, q = Math.sqrt(Math.max(0.05, 1 - (x / 1.2) ** 2)), y = 0.80 + 0.55 * rnd(i + 4100), z = s * (0.47 * q + 0.03 + 0.07 * rnd(i + 5100)); sk.push([V(x, y, z), V((rnd(i + 88) - 0.5) * 0.16, -1, s * 0.10), y - 0.13 - 0.16 * rnd(i + 7100)]); }
    for (let i = 0; i < 800; i++) { const a = (rnd(i + 12) - 0.5) * 2.6, e = i % 2 ? 1 : -1, y = 0.85 + 0.4 * rnd(i + 612); sk.push([V(e * (1.0 * Math.cos(a) * 0.98 + 0.08), y, 0.4 * Math.sin(a)), V(e * 0.12, -1, 0.06 * Math.sin(a)), y - 0.2 - 0.2 * rnd(i + 55)]); }
    this.hair = [strands(top, 0.019, HAIR, 0.5), strands(sk, 0.021, HAIR, 1)]; b.add(...this.hair);
    // woolly undercoat behind the front curtain
    const w = []; for (let i = 0; i < 430; i++) { const x = -0.85 + 1.7 * rnd(i + 21), y = 0.34 + 1.12 * rnd(i + 521), q = Math.sqrt(1 - (x / 1.2) ** 2), zz = y < 1.12 ? 0.41 : 0.44 * Math.sqrt(1 - ((y - 1.12) / 0.62) ** 2); w.push([x, y, zz * q + 0.03 * rnd(i), 0.075 + 0.05 * rnd(i + 5)]); } this.wool = puffs(w); b.add(this.wool);
    // legs and tail
    const lm = new THREE.MeshStandardMaterial({ color: '#3E241A', roughness: 0.9 }), hm = new THREE.MeshStandardMaterial({ color: '#2A2028', roughness: 0.6 }); this.legs = [];
    for (const x of [-0.68, 0.68]) for (const z of [-0.24, 0.24]) { const l = new THREE.Group(); l.position.set(x, 0.75, z); const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.5, 6, 14), lm); c.position.y = -0.33; const h = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.145, 0.14, 18), hm); h.position.y = -0.68; l.add(c, h); l.traverse((o) => (o.castShadow = true)); g.add(l); this.legs.push(l); }
    this.tail = new THREE.Group(); this.tail.position.set(-1.1, 1.25, 0); const tl = []; for (let i = 0; i < 170; i++) tl.push([V(-0.04 - 0.06 * rnd(i), -0.02 * rnd(i + 3), (rnd(i + 8) - 0.5) * 0.14), V(-0.22 - 0.2 * rnd(i + 1), -1, (rnd(i + 9) - 0.5) * 0.3), 0.6 + 0.3 * rnd(i + 2)]); this.tail.add(strands(tl, 0.019, HAIR, 0.6)); b.add(this.tail);
    // head (built facing +z, turned to +x)
    const neck = new THREE.Group(); neck.position.set(1.12, 1.22, 0); neck.rotation.y = Math.PI / 2; b.add(neck); const H = this.head = new THREE.Group(); neck.add(H); const hd = new THREE.Group(); hd.position.set(0, 0, 0.26); H.add(hd);
    const muz = rgb('#F3D3B4'), hb = rgb('#6B3E28');
    const sm = new THREE.Mesh(mesh((p) => smin(smin(ellipsoid(p, [0, 0.05, 0], [0.3, 0.29, 0.27]), ellipsoid(p, [0, -0.17, 0.2], [0.235, 0.18, 0.21]), 0.12), capsule(p, [0, 0, -0.1], [0, 0, -0.42], 0.24, 0.3), 0.15), [[-0.4, -0.45, -0.75], [0.4, 0.42, 0.5]], 0.028, (p) => mix(hb, muz, ss(0.03, -0.02, ellipsoid(p, [0, -0.2, 0.24], [0.25, 0.17, 0.24])))), vm); sm.castShadow = sm.receiveShadow = true; hd.add(sm);
    const horn = new THREE.MeshPhysicalMaterial({ color: '#F2E2C0', roughness: 0.35, clearcoat: 0.4 });
    for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([V(s * 0.18, 0.24, -0.04), V(s * 0.42, 0.3, -0.03), V(s * 0.6, 0.46, 0.02), V(s * 0.55, 0.72, 0.06)]), n = 26; const tg = new THREE.TubeGeometry(c, n, 0.062, 14), p = tg.attributes.position; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = 1 - 0.86 * Math.pow(i / n, 1.5); for (let j = 0; j <= 14; j++) { const q = i * 15 + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * k, o.y + (p.getY(q) - o.y) * k, o.z + (p.getZ(q) - o.z) * k); } } tg.computeVertexNormals(); const h = new THREE.Mesh(tg, horn); h.castShadow = true; hd.add(h); }
    this.ears = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.27, 0.12, -0.04); const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshStandardMaterial({ color: '#5A3322', roughness: 0.9 })); m.scale.set(1.5, 0.62, 0.45); m.position.x = s * 0.12; const n = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), new THREE.MeshStandardMaterial({ color: '#E8A79A', roughness: 0.9 })); n.scale.set(1.4, 0.5, 0.3); n.position.set(s * 0.13, 0, 0.034); e.add(m, n); hd.add(e); this.ears.push(e); }
    const white = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.15 }), blk = new THREE.MeshStandardMaterial({ color: '#120A08', roughness: 0.12 }), hi = new THREE.MeshBasicMaterial({ color: '#fff' }), ir = new THREE.MeshStandardMaterial({ color: '#7A4A22', roughness: 0.2, emissive: '#7A4A22', emissiveIntensity: 0.2 }), lidM = new THREE.MeshStandardMaterial({ color: '#7A4A30', roughness: 0.9 });
    const cap = (r, th, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, th).rotateX(Math.PI / 2), m); this.eyes = []; this.lids = []; this.glints = [];
    for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * 0.145, 0.055, 0.205); h.rotation.y = s * 0.2; const e = new THREE.Group(); e.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 28, 20), white), cap(0.0825, 0.9, ir), cap(0.084, 0.58, blk)); h.add(e); const a = new THREE.Mesh(new THREE.SphereGeometry(0.015, 12, 10), hi); a.position.set(0.024, 0.032, 0.077); h.add(a); const l = new THREE.Mesh(new THREE.SphereGeometry(0.089, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lidM); h.add(l); hd.add(h); this.eyes.push(e); this.lids.push(l); this.glints.push(a); const ar = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.0085, 8, 24, Math.PI), new THREE.MeshBasicMaterial({ color: '#2A140E' })); ar.position.set(0, -0.02, 0.088); ar.rotation.x = 0.1; h.add(ar); (this.arcs ||= []).push(ar); }
    for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), new THREE.MeshStandardMaterial({ color: '#7A4038' })); n.scale.set(1, 0.7, 0.4); n.position.set(s * 0.085, -0.115, 0.404); hd.add(n); }
    this.jaw = new THREE.Group(); hd.add(this.jaw); const sml = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.0095, 8, 26, Math.PI), new THREE.MeshStandardMaterial({ color: '#5A2A22' })); sml.rotation.z = Math.PI; sml.position.set(0, -0.2, 0.425); sml.rotation.x = 0.25; this.jaw.add(sml);
    this.mouth = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), new THREE.MeshStandardMaterial({ color: '#5A1420' })); this.mouth.position.set(0, -0.25, 0.375); this.mouth.visible = false; hd.add(this.mouth); this.sml = sml;
    const fr = []; for (let i = 0; i < 260; i++) { const x = (rnd(i + 31) - 0.5) * 0.44; fr.push([V(x, 0.31 - x * x * 0.9 + 0.03 * rnd(i), 0.02 + 0.17 * rnd(i + 64)), V(x * 1.1, -0.62, 0.62), 0.16 + 0.14 * rnd(i + 15) + Math.abs(x) * 0.35]); } for (let i = 0; i < 140; i++) fr.push([V((rnd(i + 5) - 0.5) * 0.24, -0.31, 0.02 + 0.24 * rnd(i + 6)), V((rnd(i + 7) - 0.5) * 0.3, -1, 0.05), 0.2 + 0.14 * rnd(i + 8)]); hd.add(strands(fr, 0.015, HAIR, 0.25));
    this.pose();
  }
  /** a point given in the yak's own space (x forward, z = his right/camera side) -> world */
  w(x, y, z) { return V(x, y, z).applyAxisAngle(V(0, 1, 0), this.group.rotation.y).add(this.group.position); }
  /** call before rendering: the wool only exists where the hair is open */
  sync() { this.wool.visible = U.uPart.value > 0.3; }
  pose({ head = [0, 0, 0], lid = 0.3, look = [0, 0], mouth = 0, ear = 0, y = 0, roll = 0, shake = 0, tail = 0, walk = 0, amp = 0 } = {}) {
    this.head.rotation.set(head[0] * D, head[1] * D, head[2] * D); this.lids.forEach((l) => (l.rotation.x = (-48 + 128 * lid) * D)); this.glints.forEach((g) => (g.visible = lid < 0.6)); this.arcs.forEach((g) => (g.visible = lid > 0.85)); this.eyes.forEach((e) => e.rotation.set(-look[1] * D, look[0] * D, 0));
    this.ears.forEach((e, i) => (e.rotation.z = (i ? -1 : 1) * (14 + ear) * D)); this.mouth.visible = mouth > 0.05; this.sml.visible = !this.mouth.visible; this.mouth.scale.set(0.8, 0.75 * mouth, 0.7); this.bodyG.position.y = y; this.bodyG.rotation.set((roll + shake) * D, 0, 0); this.tail.rotation.x = tail * D;
    this.legs.forEach((l, i) => (l.rotation.z = Math.sin(walk + (i === 0 || i === 3 ? 0 : Math.PI)) * amp * D));
  }
}
/** falling / blowing snow around a point. k = density 0..1, wind = sideways speed */
export function snow(scene, n = 420) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFFFFF', fog: false }), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); m.frustumCulled = false; scene.add(m);
  const mod = (a, b) => ((a % b) + b) % b;
  m.at = (x, y, z, t, k = 1, wind = 0, fall = 0.9) => { for (let i = 0; i < n; i++) { const on = i < n * k ? 1 : 0, s = 0.6 + rnd(i + 5) * 0.9, sp = 0.7 + 0.6 * rnd(i + 9); m.setMatrixAt(i, M.compose(V(x - 3.5 + mod(rnd(i) * 7 - t * wind * sp + 0.1 * Math.sin(t * 2 + i), 7), y - 0.3 + mod(rnd(i + 200) * 4 - t * fall * sp, 4), z - 3 + rnd(i + 400) * 4.4), Q.identity(), V(s * (1 + wind * 0.16), s, s).multiplyScalar(on))); } m.instanceMatrix.needsUpdate = true; };
  return m;
}

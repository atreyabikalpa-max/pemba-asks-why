// A stylized 3D person sculpted from SDFs (smooth, clay-like), split into rigid parts on a simple skeleton so it can
// be posed every frame. new Human({ skin, shirt, pants, shoes, hair, face: true|false, scale }).
//   h.group (add to scene; feet at y = 0) · h.pose({ spine, chest, head, shL, elL, shR, elR, hipL, knL, hipR, knR }) degrees
//   h.setXray(true) (body becomes x-ray glass with bones + organs inside, head stays) · h.setLook(mat) (Night File looks)
import * as THREE from 'three';
import { sphere, ellipsoid, capsule, smin, smax, ssub, noise3, mesh, rgb } from './sdf.js';

const D = THREE.MathUtils.degToRad;
const cache = new Map();
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };                                    // sculpts are reused across characters with the same look
function sculpt(key, f, bounds, step, color) { const k = key; if (!cache.has(k)) cache.set(k, mesh(f, bounds, step, color)); return cache.get(k); }

const detail = (m, kind) => { m.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oP;').replace('#include <begin_vertex>', '#include <begin_vertex>\noP = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 oP; float hh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(hh(i), hh(i+vec3(1,0,0)), f.x), mix(hh(i+vec3(0,1,0)), hh(i+vec3(1,1,0)), f.x), f.y), mix(mix(hh(i+vec3(0,0,1)), hh(i+vec3(1,0,1)), f.x), mix(hh(i+vec3(0,1,1)), hh(i+vec3(1,1,1)), f.x), f.y), f.z); }
    float bmp(vec3 p){ ${kind === 'skin' ? 'return 0.00018 * vn(p * 620.0) + 0.0003 * vn(p * 150.0);' : 'return 0.00045 * vn(p * vec3(520.0, 900.0, 520.0)) + 0.0034 * vn(p * vec3(17.0, 9.0, 17.0) + 2.5 * vn(p * 9.0));'} }`)
  .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float b0 = bmp(oP), bx = bmp(oP + dFdx(oP)) - b0, by = bmp(oP + dFdy(oP)) - b0; vec3 R1 = cross(dy, normal), R2 = cross(normal, dx); float dt = dot(dx, R1); vec3 gr = sign(dt) * (bx * R1 + by * R2); normal = normalize(max(abs(dt), 1e-9) * normal - 0.9 * gr); }`)
  .replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb *= ${kind === 'skin' ? '0.95 + 0.09 * vn(oP * 90.0)' : '0.94 + 0.08 * vn(oP * vec3(17.0, 9.0, 17.0)) + 0.05 * (hh(floor(oP * 700.0)) - 0.5)'};`); };
  m.customProgramCacheKey = () => 'det' + kind; return m; };
export const SKIN_MAT = () => detail(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, sheen: 0.35, sheenRoughness: 0.7, sheenColor: new THREE.Color('#ffd6c2') }), 'skin');
export const CLOTH_MAT = () => detail(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.86, sheen: 0.3, sheenRoughness: 0.8, sheenColor: new THREE.Color('#ffffff') }), 'cloth');
const fold = (p, k = 1) => k * 0.0044 * Math.pow(Math.abs(noise3(p[0] * 9 + 3 + p[1] * 9, p[1] * 17 - p[0] * 6, p[2] * 9)), 0.7);

export class Human {
  constructor(o = {}) {
    const c = { skin: '#E3A988', shirt: '#3E7CC9', pants: '#2B3550', shoes: '#F2F2F2', hair: '#3A2618', iris: '#4A3426', ...o };
    this.o = c; const face = c.face !== false, K = JSON.stringify(c);
    const S = rgb(c.skin), SH = rgb(c.shirt), PA = rgb(c.pants), SO = rgb(c.shoes);
    this.mat = CLOTH_MAT(); this.skin = SKIN_MAT(); this.parts = [];
    const add = (parent, geo, pos = [0, 0, 0], skin = false) => { const m = new THREE.Mesh(geo, parent === this.head || skin ? this.skin : this.mat); m.userData.mat = m.material; m.castShadow = true; m.receiveShadow = true; m.position.set(...pos); parent.add(m); this.parts.push(m); return m; };
    /* slightly smaller head */ const HS = 0.92; const G = (parent, pos) => { const g = new THREE.Group(); g.position.set(...pos); parent.add(g); return g; };

    this.group = new THREE.Group(); this.group.scale.setScalar(c.scale || 1);
    this.hips = G(this.group, [0, 0.93, 0]);
    // torso (pivot low in the back so the spine bends naturally)
    this.spine = G(this.hips, [0, 0.04, 0]);
    add(this.spine, sculpt('torso' + K, (p) => {
      let d = ellipsoid(p, [0, 0.34, 0], [0.185, 0.165, 0.118]);
      d = smin(d, ellipsoid(p, [0, 0.13, 0.008], [0.162, 0.17, 0.112]), 0.08);
      d = smin(d, ellipsoid(p, [0, -0.04, 0], [0.165, 0.11, 0.108]), 0.07);
      d = smin(d, capsule(p, [-0.165, 0.43, -0.005], [0.165, 0.43, -0.005], 0.062), 0.07);
      d = smin(d, capsule(p, [0, 0.46, -0.005], [0, 0.6, 0.0], 0.05, 0.047), 0.05);
      d += fold(p, 1 - sstep(0.4, 0.5, p[1])); d -= 0.004 * Math.exp(-Math.pow((p[1] - 0.022) / 0.012, 2));
      return d;
    }, [[-0.27, -0.17, -0.16], [0.27, 0.64, 0.17]], 0.0055, (p) => { const collar = ellipsoid(p, [0, 0.555, 0.03], [0.078, 0.085, 0.085]); const rib = Math.abs(collar - 0.012) < 0.008 ? 0.72 : 1, st = p[1] > 0.285 && p[1] < 0.335 ? 1 : 0; let sh = mixc(SH, rgb(c.stripe || c.shirt), st).map((v) => v * rib); if (p[1] > 0.008 && p[1] < 0.036 && !c.coat) sh = rgb('#4A2F1D'); const top = mixc(sh, S, sstep(0.006, -0.006, collar)); return mixc(PA, top, sstep(0.0, 0.03, p[1])); }));
    // head
    this.head = G(this.spine, [0, 0.58, 0]); this.head.scale.setScalar(HS);
    add(this.head, sculpt('head' + face + c.skin, (p) => {
      let d = ellipsoid(p, [0, 0.15, -0.005], [0.108, 0.128, 0.118]);
      if (!face) return smin(d, capsule(p, [0, -0.02, 0], [0, 0.06, 0.01], 0.05), 0.05);
      d = smin(d, ellipsoid(p, [0, 0.074, 0.03], [0.083, 0.082, 0.09]), 0.05);
      d = smin(d, ellipsoid(p, [0, 0.018, 0.058], [0.043, 0.033, 0.038]), 0.04);
      for (const s of [-1, 1]) { d = smin(d, ellipsoid(p, [s * 0.052, 0.075, 0.068], [0.034, 0.03, 0.031]), 0.03); d = smin(d, ellipsoid(p, [s * 0.108, 0.105, -0.005], [0.017, 0.033, 0.024]), 0.012); d = ssub(d, sphere(p, [s * 0.041, 0.124, 0.112], 0.026), 0.018); }
      d = smin(d, capsule(p, [0, 0.12, 0.104], [0, 0.088, 0.117], 0.009, 0.013), 0.02);
      d = smin(d, sphere(p, [0, 0.082, 0.113], 0.016), 0.016);
      d = smin(d, ellipsoid(p, [0, 0.043, 0.104], [0.026, 0.011, 0.012]), 0.012);
      d = ssub(d, capsule(p, [-0.024, 0.039, 0.116], [0.024, 0.039, 0.116], 0.0035), 0.004);
      return smin(d, capsule(p, [0, -0.04, -0.005], [0, 0.05, 0.005], 0.048), 0.04);
    }, [[-0.14, -0.06, -0.14], [0.14, 0.3, 0.16]], 0.0034, (p) => { const g = (x, y, z, r) => Math.exp(-(Math.pow(p[0] - x, 2) + Math.pow(p[1] - y, 2) + Math.pow(p[2] - z, 2)) / (r * r)); const red = 0.75 * g(0, 0.082, 0.12, 0.022) + 0.42 * (g(0.055, 0.078, 0.085, 0.026) + g(-0.055, 0.078, 0.085, 0.026)) + 0.6 * (g(0.118, 0.105, -0.005, 0.026) + g(-0.118, 0.105, -0.005, 0.026)); let k = mixc(S, [0.62, 0.17, 0.13], Math.min(0.5, red * 0.62)); const lip = p[2] > 0.09 && Math.pow(p[0] / 0.025, 2) + Math.pow((p[1] - 0.041) / 0.0095, 2) < 1; if (lip) k = mixc(k, [0.50, 0.15, 0.14], 0.6); const beard = sstep(0.07, 0.035, p[1]) * sstep(-0.01, 0.03, p[1]) * sstep(-0.01, 0.03, p[2]) * (lip ? 0 : 1); return mixc(k, [0.10, 0.07, 0.055], 0.2 * beard); }));
      this.mouth = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: '#3A0F10', roughness: 0.5 })); this.mouth.position.set(0, 0.038, 0.1095); this.mouth.visible = false; this.head.add(this.mouth);
    if (face) {
      const white = new THREE.MeshPhysicalMaterial({ color: '#F7F4EF', roughness: 0.2, clearcoat: 1 });
      const iris = new THREE.MeshStandardMaterial({ color: c.iris, roughness: 0.3 }), pupil = new THREE.MeshBasicMaterial({ color: '#0B0907' });
      this.eyes = [];
      for (const s of [-1, 1]) {
        const e = new THREE.Group(); e.position.set(s * 0.041, 0.124, 0.091); this.head.add(e); this.eyes.push(e);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.022, 32, 24), white); e.add(ball);
        const ir = new THREE.Mesh(new THREE.SphereGeometry(0.02232, 32, 10, 0, Math.PI * 2, 0, 0.5).rotateX(Math.PI / 2), iris); e.add(ir);
        const pu = new THREE.Mesh(new THREE.SphereGeometry(0.02245, 24, 8, 0, Math.PI * 2, 0, 0.235).rotateX(Math.PI / 2), pupil); e.add(pu);
        const hl = new THREE.Mesh(new THREE.CircleGeometry(0.0022, 12), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); hl.position.set(0.0035, 0.004, 0.0226); e.add(hl);
        // eyelids (skin): upper lid covers the top of the eye; this.lids lets shots blink / squint / widen
        const lidM = new THREE.MeshPhysicalMaterial({ color: c.skin, roughness: 0.55, sheen: 0.35, sheenColor: new THREE.Color('#ffd6c2') });
        const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0236, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.36), lidM); lid.position.set(s * 0.041, 0.124, 0.091); lid.rotation.x = 0.12; this.head.add(lid);
        const low = new THREE.Mesh(new THREE.SphereGeometry(0.0234, 32, 16, 0, Math.PI * 2, Math.PI * 0.78, Math.PI * 0.22), lidM); low.rotation.x = -0.25; low.position.copy(lid.position); this.head.add(low);
        (this.lids ||= []).push(lid);
      }
      const HA = rgb(c.hair);
      add(this.head, sculpt('hair' + c.hair, (p) => {
        let d = ellipsoid(p, [0, 0.168, -0.014], [0.118, 0.138, 0.13]);
        const line = 0.05 + 0.16 * Math.min(1, Math.max(0, (p[2] + 0.04) / 0.14));                       // hairline: low at the back, high at the front
        d = smax(d, -(p[1] - line), 0.02);
        d = smin(d, ellipsoid(p, [0.02, 0.262, 0.05], [0.085, 0.045, 0.075]), 0.04);                      // quiff
        d += 0.0055 * noise3(p[0] * 95 + 40 * p[2], p[1] * 26, p[2] * 40) + 0.0045 * noise3(p[0] * 38, p[1] * 16, p[2] * 24);
        for (const s of [-1, 1]) d = Math.min(d, capsule(p, [s * 0.022, 0.158, 0.119], [s * 0.062, 0.162, 0.108], 0.0065, 0.005)); // brows
        return d;
      }, [[-0.15, 0.02, -0.16], [0.15, 0.33, 0.16]], 0.0032, (p) => HA.map((v) => v * (0.8 + 0.5 * Math.max(0, noise3(p[0] * 110 + 40 * p[2], p[1] * 26, p[2] * 40))))));
    }
    // arms
    this.arm = {};
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R', sh = G(this.spine, [s * 0.2, 0.43, -0.005]);
      add(sh, sculpt('uarm' + K, (p) => smin(capsule(p, [0, 0, 0], [0, -0.27, 0], 0.048, 0.04), capsule(p, [0, 0.0, 0], [0, -0.135, 0], 0.063, 0.061) + fold(p), 0.004),
        [[-0.08, -0.33, -0.08], [0.08, 0.07, 0.08]], 0.005, (p) => mixc(S, SH, c.coat ? 1 : sstep(-0.142, -0.128, p[1]))));
      const el = G(sh, [0, -0.27, 0]);
      add(el, sculpt('farm' + s + c.skin + (c.glove || '') + (c.glove ? c.shirt : ''), (p) => {
        let d = capsule(p, [0, 0, 0], [0, -0.23, 0.005], 0.039, 0.031);
        d = smin(d, ellipsoid(p, [0, -0.277, 0.008], [0.041, 0.046, 0.019]), 0.024);
        for (let i = 0; i < 4; i++) { const fx = (i - 1.5) * 0.0195, len = [0.058, 0.07, 0.066, 0.05][s < 0 ? i : 3 - i]; let f = capsule(p, [fx, -0.302, 0.008], [fx * 1.12, -0.302 - len * 0.55, 0.013], 0.0098, 0.0092); f = smin(f, capsule(p, [fx * 1.12, -0.302 - len * 0.55, 0.013], [fx * 1.16, -0.302 - len, 0.024], 0.0092, 0.0078), 0.003); d = smin(d, f, 0.005); }
        d = smin(d, capsule(p, [-s * 0.03, -0.262, 0.014], [-s * 0.052, -0.293, 0.026], 0.0125, 0.0105), 0.012); d = smin(d, capsule(p, [-s * 0.052, -0.293, 0.026], [-s * 0.054, -0.322, 0.034], 0.0105, 0.009), 0.004);
        return d;
      }, [[-0.08, -0.41, -0.06], [0.08, 0.06, 0.08]], 0.0036, (p) => (c.glove ? (p[1] < -0.215 ? rgb(c.glove) : SH) : S)), [0, 0, 0], !c.glove);
      this.arm[k] = { sh, el };
    }
    // legs
    this.leg = {};
    for (const s of [-1, 1]) {
      const k = s < 0 ? 'L' : 'R', hip = G(this.hips, [s * 0.088, -0.03, 0]);
      add(hip, sculpt('thigh' + c.pants, (p) => capsule(p, [0, 0, 0], [0, -0.42, 0.005], 0.082, 0.064) + fold(p, 1.3), [[-0.1, -0.5, -0.1], [0.1, 0.1, 0.1]], 0.007, () => PA));
      const kn = G(hip, [0, -0.42, 0.005]);
      add(kn, sculpt('shin' + c.pants + c.shoes, (p) => {
        let d = capsule(p, [0, 0, 0], [0, -0.37, -0.005], 0.062, 0.056) + fold(p, 1.4);
        d = smin(d, ellipsoid(p, [0, -0.43, 0.045], [0.056, 0.05, 0.12]), 0.014);
        return smax(d, -(p[1] + 0.475), 0.01);
      }, [[-0.09, -0.5, -0.1], [0.09, 0.07, 0.19]], 0.006, (p) => (p[1] > -0.392 ? (p[1] < -0.372 ? PA.map((v) => v * 0.7) : PA) : p[1] < -0.452 ? rgb(c.coat ? '#2A2C33' : '#EFEDE6') : Math.abs(p[0]) < 0.022 && p[2] > 0.045 && p[2] < 0.115 && Math.sin(p[2] * 420) > 0.1 ? rgb('#FFFFFF') : SO)));
      this.leg[k] = { hip, kn };
    }
    this.pose({});
  }
  /** pose in degrees: spine/chest/head [x, y, z]; shL/shR [x (forward +), y, z (out +)]; elL/elR bend; hipL/hipR [x (forward +), y, z]; knL/knR bend */
  pose(q) {
    const r3 = (g, a = [0, 0, 0]) => g.rotation.set(D(a[0]), D(a[1]), D(a[2]));
    r3(this.spine, q.spine); r3(this.head, q.head);
    r3(this.arm.L.sh, [-(q.shL?.[0] ?? 0), q.shL?.[1] ?? 0, -(q.shL?.[2] ?? 6)]); this.arm.L.el.rotation.set(-D(q.elL ?? 10), 0, 0);
    r3(this.arm.R.sh, [-(q.shR?.[0] ?? 0), q.shR?.[1] ?? 0, q.shR?.[2] ?? 6]); this.arm.R.el.rotation.set(-D(q.elR ?? 10), 0, 0);
    r3(this.leg.L.hip, [-(q.hipL?.[0] ?? 0), q.hipL?.[1] ?? 0, -(q.hipL?.[2] ?? 2)]); this.leg.L.kn.rotation.set(D(q.knL ?? 2), 0, 0);
    r3(this.leg.R.hip, [-(q.hipR?.[0] ?? 0), q.hipR?.[1] ?? 0, q.hipR?.[2] ?? 2]); this.leg.R.kn.rotation.set(D(q.knR ?? 2), 0, 0);
    if (this.lids) this.lids.forEach((l) => (l.rotation.x = 0.12 + (q.lid ?? 0) * 1.25));   // lid: -0.4 wide open … 0 normal … 1 closed
    if (this.mouth) { const o = q.mouth || 0; this.mouth.visible = o > 0.03; this.mouth.scale.set(0.013 + 0.006 * o, 0.003 + 0.017 * o, 0.011); }
    if (q.look && this.eyes) this.eyes.forEach((e) => e.rotation.set(D(q.look[1] || 0), D(q.look[0] || 0), 0));
    this.group.updateMatrixWorld(true);
  }
  /** walking pose at phase ph (radians) */
  walk(ph, amt = 1) { const s = Math.sin(ph) * amt; this.pose({ hipL: [s * 26, 0, 2], hipR: [-s * 26, 0, 2], knL: Math.max(0, -Math.sin(ph + 0.6)) * 40 * amt + 4, knR: Math.max(0, Math.sin(ph + 0.6)) * 40 * amt + 4, shL: [-s * 20, 0, 6], shR: [s * 20, 0, 6], elL: 18, elR: 18, spine: [3, s * 4, 0] }); this.hips.position.y = 0.93 - Math.abs(Math.cos(ph)) * 0.012 * amt; }
  /** swap the body (not the head) to another material, e.g. x-ray glass; null restores */
  setBodyMaterial(m) { this.parts.forEach((p) => { if (p.parent !== this.head) p.material = m || p.userData.mat; p.castShadow = !m; }); }
  /** every part to one material (Night File silhouettes) */
  setAllMaterial(m) { this.parts.forEach((p) => (p.material = m)); }
}

// A furry stylised cub (big head, ringed tail, scarf), sculpted from SDFs with shell fur. Used for Pemba and his friend.
import * as THREE from 'three';
import { sphere, ellipsoid, capsule, smin, smax, ssub, noise3, mesh, rgb } from './sdf.js';
const D = Math.PI / 180, SH = 14;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function furMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fur; varying float vH; varying vec3 vOP; varying float vF;')
      .replace('#include <begin_vertex>', `vH = float(gl_InstanceID + 1) / ${SH}.0; vOP = position; vF = fur;
        vec3 transformed = position + normal * fur * vH + vec3(0.0, -0.35, 0.0) * fur * vH * vH;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vH; varying vec3 vOP; varying float vF;
        float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vF < 0.002) discard; vec3 q = vOP * 150.0; vec3 id = floor(q); float r = h31(id); float dd = length(fract(q) - 0.5);
        if (vH > 0.35 + 0.65 * r || dd > 0.72 * (1.05 - vH)) discard;
        diffuseColor.rgb *= mix(0.62, 1.22, vH) * (0.88 + 0.24 * r);`);
  };
  return m;
}
export class Critter {
  constructor(o = {}) {
    const c = { base: '#C8501C', dark: '#3A1D17', cream: '#FFF1DC', ringB: '#E89A55', stripe: '#8E3413', scarf: '#19B5A5', iris: '#A8541A', spots: false, ...o }; this.c = c;
    const B = rgb(c.base), K = rgb(c.dark), W = rgb(c.cream), R2 = rgb(c.ringB), ST = rgb(c.stripe);
    this.body = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); this.fur = furMat();
    const G = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const add = (par, f, bounds, step, col, fur) => {
      const g = mesh(f, bounds, step, col), n = g.attributes.position.count, a = new Float32Array(n), P = g.attributes.position;
      for (let i = 0; i < n; i++) a[i] = typeof fur === 'function' ? fur([P.getX(i), P.getY(i), P.getZ(i)]) : fur;
      g.setAttribute('fur', new THREE.BufferAttribute(a, 1));
      const m = new THREE.Mesh(g, this.body); m.castShadow = m.receiveShadow = true; par.add(m);
      const s = new THREE.InstancedMesh(g, this.fur, SH), I = new THREE.Matrix4(); for (let i = 0; i < SH; i++) s.setMatrixAt(i, I); s.frustumCulled = false; s.receiveShadow = true; par.add(s); return m;
    };
    const spot = (p, col) => { if (!c.spots) return col; const n = noise3(p[0] * 17 + 9, p[1] * 17, p[2] * 17); return mix(col, K, ss(0.18, 0.32, n) * 0.95); };
    this.group = new THREE.Group(); this.root = G(this.group, 0, 0, 0); this.hips = G(this.root, 0, 0.25, 0);
    this.spine = G(this.hips, 0, 0, 0);
    add(this.spine, (p) => smin(ellipsoid(p, [0, 0.1, 0], [0.165, 0.17, 0.15]), ellipsoid(p, [0, 0.25, 0], [0.125, 0.13, 0.11]), 0.08), [[-0.2, -0.1, -0.19], [0.2, 0.42, 0.19]], 0.014,
      (p) => mix(spot(p, B), c.spots ? W : K, ss(0.03, 0.09, p[2] - Math.abs(p[0]) * 0.35)), 0.03);
    // scarf
    const sm = new THREE.MeshStandardMaterial({ color: c.scarf, roughness: 0.9 }), sc = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.042, 14, 36), sm); sc.rotation.x = Math.PI / 2; sc.scale.set(1.05, 0.95, 1.15); sc.position.set(0, 0.315, 0.012); sc.castShadow = true; this.spine.add(sc);
    this.scarf = G(this.spine, 0.07, 0.3, 0.13); const st = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.13, 6, 14), sm); st.scale.z = 0.45; st.position.y = -0.085; this.scarf.add(st); st.castShadow = true;
    for (let i = 0; i < 2; i++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.0365, 0.004, 6, 14), new THREE.MeshStandardMaterial({ color: '#FFD43B', roughness: 0.9 })); b.scale.z = 0.5; b.position.y = -0.085 - i * 0.045; b.scale.y = 0.25; this.scarf.add(b); }
    // head
    this.head = G(this.spine, 0, 0.33, 0.01);
    add(this.head, (p) => {
      let d = ellipsoid(p, [0, 0.2, 0], [0.262, 0.215, 0.21]);
      for (const s of [-1, 1]) d = smin(d, ellipsoid(p, [s * 0.175, 0.13, 0.035], [0.115, 0.095, 0.11]), 0.07);
      d = smin(d, ellipsoid(p, [0, 0.12, 0.185], [0.09, 0.066, 0.075]), 0.05);
      for (const s of [-1, 1]) d = ssub(d, sphere(p, [s * 0.1, 0.215, 0.215], 0.05), 0.03);
      return d;
    }, [[-0.33, -0.05, -0.25], [0.33, 0.45, 0.29]], 0.0125, (p) => {
      const ax = Math.abs(p[0]); let col = spot(p, B);
      if (p[2] > -0.06) {
        const cheek = ellipsoid([ax, p[1], p[2]], [0.225, 0.135, 0.13], [0.085, 0.075, 0.14]); col = mix(col, W, ss(0.018, -0.012, cheek));
        const brow = ellipsoid([ax, p[1], p[2]], [0.115, 0.315, 0.16], [0.05, 0.03, 0.09]); col = mix(col, W, ss(0.012, -0.008, brow));
        const tear = capsule([ax, p[1], p[2]], [0.115, 0.17, 0.2], [0.15, 0.03, 0.15], 0.026, 0.04); if (!c.spots) col = mix(col, ST, ss(0.014, -0.006, tear));
        const muz = ellipsoid(p, [0, 0.115, 0.2], [0.1, 0.075, 0.1]); col = mix(col, W, ss(0.012, -0.012, muz));
      } return col;
    }, (p) => { const ax = Math.abs(p[0]); if (p[2] > 0.1) { const e = Math.hypot(ax - 0.1, p[1] - 0.215); if (e < 0.078) return 0; if (Math.hypot(p[0], (p[1] - 0.105) * 1.1) < 0.075) return 0.004; return 0.008 + 0.022 * ss(0.078, 0.16, e); } return 0.036; });
    this.ears = [];
    for (const s of [-1, 1]) {
      const e = G(this.head, s * 0.185, 0.35, -0.01); e.rotation.z = -s * 0.5; this.ears.push(e);
      add(e, (p) => ssub(ellipsoid(p, [0, 0.045, 0], [0.085, 0.1, 0.042]), ellipsoid(p, [0, 0.05, 0.045], [0.052, 0.066, 0.032]), 0.015), [[-0.12, -0.08, -0.07], [0.12, 0.17, 0.07]], 0.011,
        (p) => { const i = ellipsoid(p, [0, 0.05, 0.035], [0.05, 0.064, 0.035]); return p[2] < -0.005 ? B : mix(W, c.spots ? rgb('#F0A7A0') : K, ss(0.006, -0.004, i)); }, (p) => (p[2] > 0.0 && Math.hypot(p[0], p[1] - 0.05) < 0.05 ? 0.004 : 0.024));
    }
    const white = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.15 }), iris = new THREE.MeshStandardMaterial({ color: c.iris, roughness: 0.15, emissive: c.iris, emissiveIntensity: 0.25 }), blk = new THREE.MeshStandardMaterial({ color: '#0A0605', roughness: 0.12 }), hi = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    this.eyes = []; this.lids = [];
    const cap = (r, th, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, th).rotateX(Math.PI / 2), m);
    for (const s of [-1, 1]) {
      const h = G(this.head, s * 0.1, 0.215, 0.165), e = G(h, 0, 0, 0); h.rotation.y = s * 0.16; this.eyes.push(e);
      e.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 32, 24), white)); const I = cap(0.0622, 0.86, iris), P = cap(0.0634, 0.52, blk); e.add(I, P); (this.iris ||= []).push([I, P]);
      const a = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 14, 12), hi); a.position.set(0.018, 0.024, 0.0575); h.add(a); const b = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 12, 10), hi); b.position.set(-0.018, -0.018, 0.0595); h.add(b); (this.glints ||= []).push(a, b);
      const lm = new THREE.MeshStandardMaterial({ color: c.base, roughness: 0.9 }), lid = new THREE.Mesh(new THREE.SphereGeometry(0.0665, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lm); h.add(lid); this.lids.push(lid); const ar = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.0068, 8, 24, Math.PI), new THREE.MeshBasicMaterial({ color: '#2A1210' })); ar.position.set(0, -0.012, 0.0655); h.add(ar); (this.arcs ||= []).push(ar);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 24, 16), blk); nose.scale.set(1.15, 0.8, 0.8); nose.position.set(0, 0.15, 0.262); this.head.add(nose);
    this.mouth = new THREE.Mesh(new THREE.SphereGeometry(0.05, 28, 20), new THREE.MeshStandardMaterial({ color: '#5A1420', roughness: 0.6 })); this.mouth.position.set(0, 0.092, 0.232); this.head.add(this.mouth);
    this.tongue = new THREE.Mesh(new THREE.SphereGeometry(0.034, 20, 14), new THREE.MeshStandardMaterial({ color: '#F2707F', roughness: 0.5 })); this.head.add(this.tongue);
    this.smile = new THREE.Group(); for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0048, 8, 20, Math.PI), blk); t.rotation.z = Math.PI; t.position.set(s * 0.021, 0.109, 0.262); this.smile.add(t); } this.head.add(this.smile);
    // limbs
    const limb = (x, y, z, L, r0, r1, foot) => { const g = G(foot ? this.hips : this.spine, x, y, z); add(g, (p) => { let d = capsule(p, [0, 0, 0], [0, -L, 0], r0, r1); return smin(d, ellipsoid(p, [0, -L - 0.005, foot ? 0.03 : 0.005], foot ? [0.062, 0.042, 0.085] : [0.052, 0.055, 0.05]), 0.03); }, [[-0.1, -L - 0.08, -0.1], [0.1, 0.09, 0.15]], 0.0125, (p) => (c.spots ? mix(spot(p, B), W, ss(-L + 0.05, -L, p[1])) : K), 0.02); return g; };
    this.legL = limb(-0.088, 0.02, 0, 0.21, 0.068, 0.055, true); this.legR = limb(0.088, 0.02, 0, 0.21, 0.068, 0.055, true);
    this.armL = limb(-0.135, 0.26, 0.01, 0.2, 0.05, 0.045, false); this.armR = limb(0.135, 0.26, 0.01, 0.2, 0.05, 0.045, false);
    // ringed tail
    this.tail = []; let par = G(this.hips, 0, 0.04, -0.12);
    for (let i = 0; i < 8; i++) { const r = [0.055, 0.075, 0.088, 0.095, 0.096, 0.092, 0.08, 0.06][i], g = i ? G(par, 0, 0, -0.08) : par; add(g, (p) => ellipsoid(p, [0, 0, -0.04], [r, r, 0.066]), [[-0.12, -0.12, -0.13], [0.12, 0.12, 0.05]], 0.0145, () => (c.spots ? (i % 2 ? K : B) : i === 7 ? K : i % 2 ? R2 : ST), 0.034); this.tail.push(g); par = g; }
    this.pose({});
  }
  /** degrees. lid: -0.3 very wide .. 1 closed. mouth 0..1.2 open. look [x,y] degrees. tail {up, curl, wag} */
  pose({ spine = [0, 0, 0], head = [0, 0, 0], armL = [0, 0, -12], armR = [0, 0, 12], legL = [0, 0, 0], legR = [0, 0, 0], lid = 0.05, mouth = 0, look = [0, 0], y = 0, tail = {}, ear = 0, pupil = 1, squash = 0, scarf = 0 } = {}) {
    const r = (o, a) => o.rotation.set(a[0] * D, a[1] * D, a[2] * D);
    r(this.spine, spine); r(this.head, head); r(this.armL, armL); r(this.armR, armR); r(this.legL, legL); r(this.legR, legR);
    this.root.position.y = y; this.root.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
    this.eyes.forEach((e) => e.rotation.set(-look[1] * D, look[0] * D, 0)); this.lids.forEach((l) => (l.rotation.x = (-48 + 128 * lid) * D));
    this.glints.forEach((g) => (g.visible = lid < 0.45)); this.arcs.forEach((g) => (g.visible = lid > 0.85)); this.iris.forEach(([i, p]) => { const q = 0.55 + 0.45 * pupil; i.scale.set(q, q, 1.0); p.scale.set(pupil, pupil, 1.0 + (1 - pupil) * 0.02); });
    const m = Math.max(0, mouth); this.mouth.visible = this.tongue.visible = m > 0.04; this.smile.visible = !this.mouth.visible;
    this.mouth.scale.set(0.75 + 0.35 * m, 0.9 * m + 0.05, 0.75); this.mouth.position.y = 0.1 - 0.028 * m; this.tongue.scale.set(0.8, 0.34 * m, 0.55); this.tongue.position.set(0, 0.095 - 0.05 * m, 0.249); this.tongue.visible = m > 0.3;
    this.ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (0.5 + ear * D); });
    const T = { up: 25, curl: 7, wag: 0, ...tail }; this.tail.forEach((g, i) => g.rotation.set((i ? T.curl : T.up) * D, (T.wag * (0.5 + i * 0.25)) * D, 0));
    this.scarf.rotation.set(-scarf * D, 0, 8 * D);
  }
  /** cartoon panic run: ph in steps (1 = one full cycle), arms up and flailing when panic = 1 */
  run(ph, panic = 1, extra = {}) {
    const a = ph * Math.PI * 2, s = Math.sin(a), b = Math.abs(Math.cos(a));
    this.pose({ y: 0.09 * b, squash: 0.05 * (1 - b), spine: [12, 6 * s, 3 * s], head: [-8 + 3 * b, -5 * s, -4 * s],
      legL: [-62 * s, 0, 0], legR: [62 * s, 0, 0],
      armL: panic ? [-20 + 14 * s, 0, -112 - 24 * Math.sin(a * 2)] : [58 * s, 0, -14], armR: panic ? [-20 - 14 * s, 0, 112 + 24 * Math.sin(a * 2 + 1)] : [-58 * s, 0, 14],
      tail: { up: 38 + 12 * b, curl: 4, wag: 9 * s }, scarf: 25 + 20 * b, ...extra });
  }
}

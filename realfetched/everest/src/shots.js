// WHAT IF YOU WERE DROPPED ON EVEREST RIGHT NOW? : Strange Vitals pilot
import * as THREE from 'three';
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { L, Le, Wd, T } from './core/timing.js';
import { camera } from './core/engine.js';
import { Human } from './core/human.js';
import * as SETS from './core/sets.js';
import { everest, ground } from './core/everest.js';
import { ellipsoid, smin, smax, noise3, mesh } from './core/sdf.js';
import { label, pill, blackout } from './core/look2d.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
function screen(p, cam) { const v = p.clone().project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }

export function buildShots(E) {
  const S = [], CUES = [], add = (o) => (S.push(o), o), cue = (t, type, o = {}) => CUES.push({ t: +t.toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08), cam = camera(32); cam.far = 900; cam.updateProjectionMatrix();
  const OUT = { aperture: 0.0012, maxblur: 0.006, bloom: 0.16, bloomThreshold: 0.95, vignette: 0.2, exposure: 1.0, warm: 0 }, X_ = { aperture: 0.0015, bloom: 0.55, bloomThreshold: 0.4, vignette: 0.45 }, VL = { aperture: 0.005, maxblur: 0.012, bloom: 0.6, bloomThreshold: 0.5, focus: 3.2 };
  const M = everest(E), hero = new Human({ shirt: '#F0B429', stripe: '#FFFFFF', pants: '#2F4468', shoes: '#C73A32' }); M.scene.add(hero.group);
  // a small happy mouth for the "strangely happy" moment
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0042, 8, 24, Math.PI * 0.8), new THREE.MeshStandardMaterial({ color: '#7E2F2B', roughness: 0.6 })); smile.rotation.z = Math.PI * 1.1; smile.position.set(0, 0.058, 0.1165); smile.visible = false; hero.head.add(smile);
  // climbers: puffy suits, beanies
  const suit = (shirt, pants, hair, skin, seam) => { const h = new Human({ shirt, pants, hair, skin, shoes: '#E8B21C', coat: true, glove: '#1E2026' }); h.parts[0].scale.set(1.16, 1.02, 1.3); for (const k of ['L', 'R']) { h.arm[k].sh.scale.set(1.25, 1, 1.25); h.leg[k].hip.scale.set(1.14, 1, 1.14); h.arm[k].el.scale.set(1.12, 1.02, 1.12);
      const lp = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.0095, 8, 32), new THREE.MeshStandardMaterial({ color: '#D9DDE3', roughness: 0.7 })); lp.rotation.x = Math.PI / 2 + 0.12; lp.position.set(0, -0.06, 0); h.leg[k].hip.add(lp); }
    // harness, carabiners, shoulder straps, ice axe
    const web = new THREE.MeshStandardMaterial({ color: '#D9DDE3', roughness: 0.7 }), steel = new THREE.MeshStandardMaterial({ color: '#C9CED6', metalness: 0.9, roughness: 0.3 }), blk = new THREE.MeshStandardMaterial({ color: '#2B3448', roughness: 0.85 });
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.168, 0.014, 10, 48), web); belt.rotation.x = Math.PI / 2; belt.scale.set(1.12, 0.92, 1.6); belt.position.y = -0.045; h.spine.add(belt);
    for (const [x, c] of [[-0.09, '#E7472F'], [0.0, '#C9CED6'], [0.1, '#3FA7E0']]) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0045, 8, 24), new THREE.MeshStandardMaterial({ color: c, metalness: 0.8, roughness: 0.3 })); m.scale.y = 1.5; m.position.set(x, -0.085, 0.155 - Math.abs(x) * 0.35); h.spine.add(m); }
    for (const q of [-1, 1]) { const st = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(q * 0.115, 0.5, -0.1), V3(q * 0.118, 0.515, 0.0), V3(q * 0.112, 0.43, 0.135), V3(q * 0.12, 0.3, 0.158), V3(q * 0.17, 0.17, 0.1), V3(q * 0.17, 0.14, -0.04)]), 40, 0.013, 8), blk); st.castShadow = true; h.spine.add(st); }
    const axe = new THREE.Group(), sh = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.52, 12), new THREE.MeshStandardMaterial({ color: '#F07A1E', roughness: 0.45 })), hd = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.2), steel); hd.position.set(0, 0.26, 0.01); sh.castShadow = hd.castShadow = true; axe.add(sh, hd); axe.position.set(0, -0.315, 0.035); axe.rotation.x = 1.45; h.arm.R.el.add(axe);
    h.parts.filter((q) => q.parent === h.head)[1].visible = false;
    const puff = new THREE.MeshPhysicalMaterial({ color: shirt, roughness: 0.55, sheen: 0.5, side: THREE.DoubleSide });
    const hood = new THREE.Mesh(mesh((p) => smax(smax(ellipsoid(p, [0, 0.135, -0.02], [0.158, 0.19, 0.165]), -ellipsoid(p, [0, 0.135, -0.02], [0.135, 0.165, 0.142]), 0.01), -ellipsoid(p, [0, 0.105, 0.19], [0.1, 0.125, 0.16]), 0.02), [[-0.18, -0.08, -0.2], [0.18, 0.34, 0.18]], 0.006), puff); hood.castShadow = true; h.head.add(hood);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.02, 12, 40), new THREE.MeshStandardMaterial({ color: '#E9DFC8', roughness: 1 })); rim.scale.set(0.98, 1.2, 1); rim.position.set(0, 0.112, 0.088); h.head.add(rim);
    const gog = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.075, 8, 24), new THREE.MeshPhysicalMaterial({ color: '#1B2A52', roughness: 0.08, metalness: 0.6, clearcoat: 1, emissive: '#FF7A1E', emissiveIntensity: 0.12 })); gog.rotation.z = Math.PI / 2; gog.scale.z = 0.7; gog.position.set(0, 0.126, 0.105); h.head.add(gog);
    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.26, 8, 20), new THREE.MeshStandardMaterial({ color: '#2B3448', roughness: 0.8 })); pack.scale.z = 0.7; pack.position.set(0, 0.27, -0.21); pack.castShadow = true; h.spine.add(pack);
    for (const y of [0.05, 0.19, 0.33]) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.168 + (y > 0.1 ? 0.014 : 0), 0.007, 8, 40), h.mat2 ||= new THREE.MeshStandardMaterial({ color: seam, roughness: 0.8 })); b.rotation.x = Math.PI / 2; b.scale.set(1.1, 0.88, 1); b.position.y = y; h.spine.add(b); }
    h.group.visible = false; M.scene.add(h.group); return h; };
  const C = [suit('#D93A28', '#22262F', '#1F2F55', '#B97A56', '#B52C1D'), suit('#1F66D6', '#22262F', '#7A1E2C', '#D9A07C', '#164FAA'), suit('#EFA51C', '#22262F', '#2A2A30', '#A66A48', '#C98410')];
  const X = SETS.xrayStage(E), xh = new Human({}), xm = SETS.xrayMaterial(); xh.setBodyMaterial(xm); const I = SETS.insides(); xh.spine.add(I.group); X.scene.add(xh.group);
  const VS = SETS.vessel(E), CY = new THREE.Color('#4FD1E8'), RED = new THREE.Color('#FF3B3B'), BL = new THREE.Color('#6A7FD8');
  // glass head with a glowing brain
  const X2 = SETS.xrayStage(E), bh = new Human({}), xm2 = SETS.xrayMaterial(); bh.setAllMaterial(xm2); bh.parts.forEach((p) => (p.castShadow = false)); bh.eyes.forEach((e) => (e.visible = false)); bh.lids.forEach((l) => (l.visible = false)); bh.head.children.forEach((c) => { if (c.geometry?.type === 'SphereGeometry') c.visible = false; }); X2.scene.add(bh.group);
  const hairMesh = bh.parts.filter((p) => p.parent === bh.head)[1]; if (hairMesh) hairMesh.visible = false;
  const brainM = new THREE.MeshPhysicalMaterial({ color: '#F08FA6', roughness: 0.4, clearcoat: 0.7, emissive: '#F0607F', emissiveIntensity: 0.5 });
  const brain = new THREE.Mesh(mesh((p) => { let d = smin(ellipsoid(p, [-0.03, 0, 0], [0.043, 0.055, 0.078]), ellipsoid(p, [0.03, 0, 0], [0.043, 0.055, 0.078]), 0.006); d = smin(d, ellipsoid(p, [0, -0.042, -0.045], [0.042, 0.024, 0.03]), 0.012); const wx = 0.35 * noise3(p[0] * 30, p[1] * 30, p[2] * 30), n = noise3(p[0] * 52 + 3 + wx * 3, p[1] * 52 + wx * 3, p[2] * 40 - wx * 3), gr = Math.pow(Math.max(0, 1 - Math.abs(n) * 2.4), 1.6); return d + 0.0068 * gr + 0.006 * Math.max(0, 1 - Math.abs(p[0]) / 0.006) - 0.002; }, [[-0.09, -0.085, -0.095], [0.09, 0.07, 0.095]], 0.0017), brainM); brain.position.set(0, 0.182, -0.012); bh.head.add(brain);

  const pufT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const PUFF = Array.from({ length: 14 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: pufT, transparent: true, depthWrite: false })); m.visible = false; M.scene.add(m); return m; });
  /** frozen breath leaving a mouth every `per` s */
  const vapour = (h, lt, per = 0.9, k = 1) => { const o = h.head.localToWorld(V3(0, 0.04, 0.13)), f = h.head.localToWorld(V3(0, 0.02, 1)).sub(o).normalize(); PUFF.forEach((m, i) => { const a = lt / per - Math.floor(lt / per) - i * 0.03, u = a < 0 ? a + 1 : a; if (lt < 0.15 || (a < 0 && lt < per)) { m.visible = false; return; } m.visible = true; m.position.copy(o).addScaledVector(f, 0.42 * eo(u)).add(V3(0.5 * u * u + 0.04 * Math.sin(i * 7), 0.05 * u + 0.04 * Math.cos(i * 5) * u, 0)); m.scale.setScalar(0.05 + 0.3 * u); m.material.opacity = k * 0.13 * (1 - u) * Math.min(1, u * 8); m.material.rotation = i; }); };
  const bones = (on) => I.group.children.forEach((c) => { if (c !== I.heart && !I.lungs.includes(c)) c.visible = on; });
  const chest = (h, k) => h.parts[0].scale.set(1 + 0.03 * k, 1 + 0.012 * k, 1 + 0.08 * k), lungs = (k) => I.lungs.forEach((l) => l.scale.set(1 + 0.14 * k, 1 + 0.11 * k, 1 + 0.14 * k));
  const shiver = (t, a = 1) => a * 0.9 * Math.sin(t * 46) * (0.6 + 0.4 * Math.sin(t * 7));
  const reset = () => { hero.pose({}); chest(hero, 0); hero.group.visible = true; hero.group.position.set(0, 0, 0); hero.group.rotation.set(0, 0, 0); hero.hips.position.y = 0.93; smile.visible = false; PUFF.forEach((p) => (p.visible = false)); C.forEach((c) => (c.group.visible = false)); xh.pose({}); chest(xh, 0); lungs(0); I.heart.scale.setScalar(1); I.heart.material.emissiveIntensity = 0.18; bones(true); xm.uniforms.uCol.value.copy(CY); cam.up.set(0, 1, 0); cam.fov = 32; };
  const out = (t, focus, ex = {}, wind = 1) => { cam.updateProjectionMatrix(); M.update(t, wind); E.render(M.scene, cam, { ...OUT, focus, ...ex }); };
  const breath = (t, f) => 0.5 - 0.5 * Math.cos(t * f);

  // 1a · HOOK: falling out of the sky, landing on the summit
  const face = Wd('cold', 0) - 0.12;
  add({ id: 'S01', at: 0, note: 'hero drops out of the sky onto the summit', draw(lt, d, t, blit) {
    reset(); const land = 0.7, k = clamp(lt / land), y = lt < land ? 1.5 * (1 - k * k) : 0, q = lt < land ? 0 : Math.exp(-(lt - land) * 5) * Math.cos((lt - land) * 9), up = seg(lt, land + 0.3, land + 1.0), fl = lt < land ? 1 : 0;
    const crouch = lt < land ? 0 : Math.max(0, (1 - eio(up)) * 0.9 + q * 0.12), sh = shiver(t, lt > land ? 1 : 0);
    hero.group.position.set(0, y + ground(0, 0), 0); hero.hips.position.y = 0.93 - 0.3 * crouch; const fl2 = 14 * Math.sin(lt * 17) * fl;
    hero.pose({ hipL: [70 * crouch + 34 * fl + fl2, 0, 8], hipR: [70 * crouch - 16 * fl - fl2, 0, 8], knL: 95 * crouch + 40 * fl, knR: 95 * crouch + 50 * fl, spine: [26 * crouch - 8 * fl, sh, 0], head: [-14 * crouch + 6 * fl, 34 * Math.sin((lt - land) * 2.4) * (1 - fl), 0], shL: [30 * crouch + 50 * fl + 36 * eo(up) + fl2, 55 * eo(up), 105 * fl + 8], shR: [30 * crouch + 50 * fl + 36 * eo(up) - fl2, -55 * eo(up), 105 * fl + 8], elL: 20 + 84 * eo(up), elR: 20 + 84 * eo(up), lid: -0.4, mouth: 1 - 0.6 * up });
    const a = lerp(-0.95, 0.12, eio(clamp(lt / d))), R = lerp(4.7, 4.9, eio(clamp(lt / d))); cam.fov = 38; cam.position.set(Math.sin(a) * R, lerp(0.75, 1.75, eio(clamp(lt / d))), Math.cos(a) * R); cam.lookAt(0, lerp(2.15, 1.0, eio(clamp(lt / land))), 0); const kick = lt > land ? 0.05 * Math.exp(-(lt - land) * 9) * Math.sin(lt * 90) : 0; cam.position.y += kick; out(t, R); blit();
    if (lt > land && lt < land + 0.6) { const [px, py] = screen(V3(0, 0.05, 0.1), cam), z = (lt - land) / 0.6; for (let i = 0; i < 60; i++) { const an = -Math.PI * rnd(i), r = (60 + 300 * rnd(i + 50)) * eo(z), rr = (6 + 34 * rnd(i + 90)) * (0.6 + z); const x = px + Math.cos(an) * r * 1.4, yy = py + Math.sin(an) * r * 0.5 + 60 * z * z, g = ctx.createRadialGradient(x, yy, 0, x, yy, rr); g.addColorStop(0, `rgba(255,255,255,${0.8 * (1 - z)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - rr, yy - rr, rr * 2, rr * 2); } }
  } });
  cue(0, 'wind', { dur: L(2) }); cue(0.02, 'slide', { dur: 0.7 }); cue(0.7, 'slam', { gain: 0.9 });
  // 1b · close: shivering. A snowflake appears and is struck out: it isn't the cold
  const no = Wd('wouldn', 0) - face, airAt = L(1) - 0.06;
  add({ id: 'S02', at: face, note: 'face close-up shivering; snowflake struck out', draw(lt, d, t, blit) {
    reset(); const b = breath(lt, 7); chest(hero, b); hero.pose({ head: [-4 + 3 * b, -8 + 12 * Math.sin(lt * 1.7), shiver(t, 1.1)], spine: [4 - 3 * b, 0, shiver(t, 0.8)], shL: [38, 52, 8], shR: [38, -52, 8], elL: 104, elR: 104, lid: -0.35, look: [10 * Math.sin(lt * 3), -2], mouth: 0.25 + 0.35 * b }); vapour(hero, lt, 0.9);
    cam.position.copy(lerpV(V3(0.62, 1.6, 1.5), V3(0.34, 1.64, 1.08), eio(lt / d))); cam.lookAt(0, 1.6, 0); out(t, cam.position.distanceTo(V3(0, 1.66, 0.1)), { aperture: 0.0025 }); blit();
    const p = eob(seg(lt, 0.05, 0.3)), x = seg(lt, no, no + 0.18); if (p > 0) { ctx.save(); ctx.translate(540, 270); ctx.scale(p * 0.92, p * 0.92); ctx.fillStyle = 'rgba(12,14,20,0.82)'; ctx.beginPath(); ctx.arc(0, 0, 138, 0, 7); ctx.fill(); ctx.strokeStyle = x > 0 ? 'rgba(190,232,255,0.55)' : '#BEE8FF'; ctx.lineWidth = 13; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i * Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -94); ctx.moveTo(-25, -76); ctx.lineTo(0, -52); ctx.lineTo(25, -76); ctx.stroke(); ctx.restore(); } if (x > 0) { ctx.strokeStyle = '#FF3B3B'; ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(-102, -102); ctx.lineTo(lerp(-102, 102, eo(x)), lerp(-102, 102, eo(x))); ctx.stroke(); } ctx.restore(); }
  } });
  cue(face, 'whoosh'); cue(face + 0.2, 'gasp', { gain: 0.6 }); cue(face + no + 0.05, 'pop');
  // 2 · the air would: he grabs his throat, camera pulls away until he is tiny on the roof of the world
  add({ id: 'S03', at: airAt, note: 'he gasps; fast pull-back to a tiny figure on the summit', draw(lt, d, t, blit) {
    reset(); const b = breath(lt, 8), k = eio(seg(lt, 0.25, d + 0.25)); chest(hero, b); hero.pose({ head: [-16 + 5 * b, 0, shiver(t, 0.5)], spine: [8 - 5 * b, 0, 0], shL: [48, 30, 4], shR: [48, -30, 4], elL: 128, elR: 128, lid: -0.4, mouth: 0.6 + 0.4 * b });
    const R = lerp(1.7, 17, k * k), a = lerp(0.25, 0.75, k); cam.fov = lerp(34, 44, k); cam.position.set(Math.sin(a) * R, lerp(1.62, 5.4, k), Math.cos(a) * R); cam.lookAt(0, lerp(1.56, 0.7, k), 0); out(t, R); blit();
  } });
  cue(airAt, 'slam', { gain: 0.7 }); cue(airAt + 0.05, 'gasp'); cue(airAt + 0.3, 'slide', { dur: 0.7 });

  // 3a · what "thin air" means: the same breath at the beach and up here
  const gives = Wd('gives', 2) - 0.12, AIR = new THREE.Group(); AIR.visible = false; M.scene.add(AIR);
  const o2M = new THREE.MeshPhysicalMaterial({ color: '#0A86C8', roughness: 0.25, clearcoat: 1, emissive: '#0A6FB0', emissiveIntensity: 0.3 }), glassM = new THREE.MeshPhysicalMaterial({ color: '#EAF7FF', roughness: 0.04, transparent: true, opacity: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const rimM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n, v; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 n, v; void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.6); gl_FragColor = vec4(vec3(1.0), 0.95 * f); }' });
  const o2G = [new THREE.SphereGeometry(0.042, 20, 14).translate(-0.03, 0, 0), new THREE.SphereGeometry(0.042, 20, 14).translate(0.03, 0, 0)];
  const globes = [[30, 7.32], [10, 5.92]].map(([n, y], k) => { const g = new THREE.Group(); g.position.set(0, y, 0); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 64, 48), glassM), new THREE.Mesh(new THREE.SphereGeometry(0.6, 64, 48), rimM)); const ms = Array.from({ length: n }, () => { const q = new THREE.Group(); o2G.forEach((G) => q.add(new THREE.Mesh(G, o2M))); g.add(q); return q; }); AIR.add(g); return { g, ms, k }; });
  { const st = cut(2);
    add({ id: 'S04a', at: st, note: 'one breath at the beach (30 oxygen) vs on Everest (10)', draw(lt, d, t, blit) {
      reset(); hero.group.visible = false; AIR.visible = true; globes.forEach(({ g, ms, k }) => { g.scale.setScalar(Math.max(0.001, eob(seg(lt, 0.02 + k * 0.45, 0.32 + k * 0.45)))); ms.forEach((q, i) => { const z = 1 - 2 * (i + 0.5) / ms.length, a = i * 2.39996 + 0.5 * lt * (i % 2 ? 1 : -1), r = 0.46 * Math.cbrt(0.12 + 0.88 * rnd(i * 3 + k)); const w = Math.sqrt(1 - z * z); q.position.set(Math.cos(a) * w * r + 0.03 * Math.sin(lt * 3 + i), z * r + 0.03 * Math.cos(lt * 2.6 + i * 2), Math.sin(a) * w * r); q.rotation.set(lt * 1.2 + i, lt + i * 2, i); }); });
      const a = lerp(0.5, 0.66, lt / d); cam.fov = 38; cam.position.set(Math.sin(a) * 6.1, 6.2, Math.cos(a) * 6.1); cam.lookAt(0, 5.95, 0); out(t, 6.1, { bloom: 0.05 }); blit(); AIR.visible = false;
      globes.forEach(({ g, k }) => { const [x, y] = screen(V3(0, g.position.y - 0.66, 0), cam); pill(k ? 'ONE BREATH ON EVEREST' : 'ONE BREATH AT THE BEACH', x, y, eob(seg(lt, 0.12 + k * 0.45, 0.4 + k * 0.45)), k ? '#FFD43B' : '#FFFFFF', 'rgba(12,14,20,0.86)', 50); });
    } });
    cue(st, 'whoosh'); cue(st + 0.1, 'pop'); cue(st + 0.55, 'pop'); }

  // 3 · a third of the oxygen: x-ray lungs, three O2 dots, two go out
  { const st = gives, third = Wd('third', 2) - st;
    add({ id: 'S04', at: st, note: 'x-ray lungs; O2 three dots, two vanish', draw(lt, d, t, blit) {
      reset(); const b = breath(lt, 3.6); lungs(b * 1.3); chest(xh, b); xh.pose({ head: [-4 + 5 * b, -8, 0], lid: -0.3 });
      cam.position.copy(lerpV(V3(0.75, 1.6, 2.5), V3(0.42, 1.56, 2.0), eio(lt / d))); cam.lookAt(0, 1.52, 0); cam.updateProjectionMatrix(); E.render(X.scene, cam, { ...X_, focus: cam.position.distanceTo(V3(0, 1.35, 0)) }); blit();
      for (let i = 0; i < 3; i++) { const p = eob(seg(lt, 0.0 + i * 0.05, 0.2 + i * 0.05)), off = i ? seg(lt, third - 0.05 + i * 0.12, third + 0.2 + i * 0.12) : 0; if (p <= 0) continue; ctx.save(); ctx.translate(300 + i * 240, 300); ctx.scale(p * (1 - off * 0.12), p * (1 - off * 0.12)); ctx.beginPath(); ctx.arc(0, 0, 92, 0, 7); ctx.fillStyle = off > 0.5 ? 'rgba(20,28,44,0.85)' : '#4FD1E8'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = off > 0.5 ? 'rgba(160,180,210,0.45)' : '#EAFBFF'; ctx.stroke(); ctx.font = '900 72px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = off > 0.5 ? 'rgba(160,180,210,0.5)' : '#07202E'; ctx.fillText('O₂', 0, 4); ctx.restore(); }
    } });
    cue(st, 'whoosh'); cue(st + 0.3, 'inhale', { dur: 1.4 }); cue(st + third + 0.1, 'pop'); cue(st + third + 0.25, 'pop'); }

  // 4 · lungs pump faster / heart races
  const heart = Wd('heart', 3) - 0.1;
  { const st = cut(3);
    add({ id: 'S05', at: st, note: 'side x-ray: lungs pumping hard', draw(lt, d, t, blit) {
      reset(); const b = breath(lt, 13); lungs(b * 1.6); chest(xh, b * 1.4); xh.pose({ spine: [10 - 5 * b, 0, 0], head: [-10 + 6 * b, -10, 0], shL: [30, 0, 10], shR: [30, 0, 10], elL: 40, elR: 40, lid: -0.35 });
      cam.position.copy(lerpV(V3(-1.35, 1.4, 1.35), V3(-1.0, 1.38, 1.05), eio(lt / d))); cam.lookAt(0, 1.34, 0); cam.updateProjectionMatrix(); E.render(X.scene, cam, { ...X_, focus: cam.position.distanceTo(V3(0, 1.34, 0)) }); blit();
      const [lx, ly] = screen(V3(-0.08, 1.36, 0.05), cam); label('LUNGS', 820, 760, lx, ly, eob(seg(lt, 0.2, 0.45)));
    } });
    cue(st, 'whoosh'); for (let k = 0; st + 0.1 + k * 0.48 < heart; k++) cue(st + 0.1 + k * 0.48, 'gasp', { gain: 0.8 });
    const bps = 2.35, beat = (lt) => { const c = (lt * bps) % 1; return Math.exp(-c * 6); };
    add({ id: 'S06', at: heart, note: 'heart close-up racing, 140 bpm', draw(lt, d, t, blit) {
      reset(); bones(false); const p = beat(lt); lungs(breath(lt, 13)); xm.uniforms.uCol.value.multiplyScalar(0.45); I.heart.scale.setScalar(1 + p * 0.2); I.heart.material.emissiveIntensity = 0.2 + p * 0.9; const h0 = V3(0.025, 1.37, 0.07);
      cam.position.copy(lerpV(V3(0.3, 1.46, 0.75), V3(0.14, 1.41, 0.5), eio(lt / d))); cam.lookAt(h0); cam.updateProjectionMatrix(); E.render(X.scene, cam, { ...X_, bloom: 0.6, aperture: 0.004, focus: cam.position.distanceTo(h0) }); blit();
      ctx.save(); ctx.strokeStyle = '#FF5A6A'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.shadowColor = '#FF3048'; ctx.shadowBlur = 26; ctx.beginPath(); for (let x = 0; x <= 1080; x += 6) { const u = ((x / 1080) * 3.2 - 0), ph = u % 1; let y = 0; if (ph > 0.42 && ph < 0.47) y = (ph - 0.42) / 0.05 * 0.25; else if (ph < 0.53 && ph >= 0.47) y = -((ph - 0.47) / 0.03 < 1 ? (ph - 0.47) / 0.03 : 2 - (ph - 0.47) / 0.03) * 1.2; else if (ph >= 0.53 && ph < 0.58) y = (0.58 - ph) / 0.05 * 0.35; if (x > (lt * 1500) % 1500) break; ctx.lineTo(x, 380 + y * 130); } ctx.stroke(); ctx.restore();
    } });
    cue(heart, 'whoosh'); for (let k = 0; heart + k / bps < cut(4); k++) cue(heart + k / bps, 'heartbeat', { gain: 0.9 }); }

  // 5 · blood runs out of oxygen: cells go dark
  { const st = cut(4);
    add({ id: 'S07', at: st, note: 'vessel: bright cells turn dark, OXYGEN % falls', draw(lt, d, t, blit) {
      reset(); const k = eio(seg(lt, 0.15, d - 0.1)); VS.update(t, -lt * 1.5, 0, k); VS.light.color.set('#FFB0A0').lerp(BL, k * 0.6); cam.position.set(Math.sin(lt) * 0.08, 0, -lt * 1.5); cam.lookAt(0.12, -0.06, -lt * 1.5 - 5); cam.updateProjectionMatrix(); E.render(VS.scene, cam, { ...VL, exposure: 1 - 0.3 * k }); blit(); VS.light.color.set('#FFB0A0');
      const x = 240, w = 600, y = 330; ctx.save(); ctx.globalAlpha = seg(lt, 0.1, 0.35); ctx.fillStyle = 'rgba(12,14,20,0.82)'; ctx.beginPath(); ctx.roundRect(x - 34, y - 104, w + 68, 200, 44); ctx.fill(); ctx.font = '900 46px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('OXYGEN IN YOUR BLOOD', 540, y - 46); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(x, y + 4, w, 54, 27); ctx.fill(); ctx.fillStyle = k > 0.45 ? '#FF4D5E' : '#4FD1E8'; ctx.beginPath(); ctx.roundRect(x, y + 4, w * (0.96 - 0.6 * k), 54, 27); ctx.fill(); ctx.restore();
    } });
    cue(st, 'whoosh'); cue(st + 0.2, 'slide', { dur: 1 }); }

  // 6 · the brain fails first
  { const st = Wd('first', 4) - 0.3;
    add({ id: 'S08', at: st, note: 'glass head, brain flickers red then dims', draw(lt, d, t, blit) {
      reset(); const p = 0.5 + 0.5 * Math.sin(lt * 16), k = seg(lt, 0.1, d); bh.pose({ head: [4 * Math.sin(lt * 2), -20 + 10 * k, 0] }); xm2.uniforms.uCol.value.copy(CY).lerp(RED, 0.35 * k); brainM.emissive.set('#F0607F').lerp(new THREE.Color('#FF1020'), p * k); brainM.emissiveIntensity = 0.35 + 1.1 * p * (0.3 + 0.7 * k);
      cam.position.copy(lerpV(V3(0.85, 1.82, 1.0), V3(0.5, 1.8, 0.68), eio(lt / d))); cam.lookAt(0, 1.7, 0); cam.updateProjectionMatrix(); E.render(X2.scene, cam, { ...X_, focus: cam.position.distanceTo(V3(0, 1.72, 0)) }); blit();
    } });
    cue(st, 'whoosh'); cue(st + 0.15, 'alarm', { dur: 1.3 }); }

  // 6b · two minutes: orbit, countdown
  { const st = cut(5);
    add({ id: 'S08b', at: st, note: 'wide orbit, timer 2:00 running', draw(lt, d, t, blit) {
      reset(); const b = breath(lt, 6); chest(hero, b); hero.pose({ head: [6, 30 * Math.sin(lt * 1.6), 0], spine: [5, 14 * Math.sin(lt * 1.6), shiver(t, 0.6)], shL: [36, 55, 6], shR: [36, -55, 6], elL: 104, elR: 104, lid: -0.35, mouth: 0.2 + 0.3 * b }); vapour(hero, lt, 1);
      const a = lerp(1.15, 0.45, eio(lt / d)); cam.fov = 38; cam.position.set(Math.sin(a) * 5.0, 1.9, Math.cos(a) * 5.0); cam.lookAt(0, 1.15, 0); out(t, 5.0); blit();
      const s = Math.max(0, 120 - Math.floor(lt * 11)); pill(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 540, 370, eob(seg(lt, 0.05, 0.3)), '#FFD43B', 'rgba(12,14,20,0.82)', 104);
    } });
    cue(st, 'whoosh'); for (let k = 0; st + 0.3 + k * 0.45 < cut(6); k++) cue(st + 0.3 + k * 0.45, 'tock'); }

  // 7 · tunnel vision (through his eyes), then strangely happy
  const scary = Wd('scary', 6) - 0.32, happy = Wd('amazing', 6);
  { const st = cut(6);
    add({ id: 'S09', at: st, note: 'POV: the view narrows to a tunnel, double image', draw(lt, d, t, blit) {
      reset(); hero.group.visible = false; const k = eio(seg(lt, 0.15, d - 0.25)); cam.fov = lerp(48, 40, k); cam.position.set(0.1 + 0.05 * Math.sin(lt * 2.1), 1.62 + 0.03 * Math.sin(lt * 3), 0.9); cam.up.set(0.1 * Math.sin(lt * 1.6), 1, 0); cam.lookAt(0.9 + 0.35 * Math.sin(lt * 0.9), 0.35, -6); out(t, 6); blit();
      ctx.save(); ctx.globalAlpha = 0.4 * k; ctx.setTransform(1, 0, 0, 1, 26 * Math.sin(lt * 5), 12 * Math.cos(lt * 4)); ctx.drawImage(ctx.canvas, 0, 0); ctx.restore();
      const R = lerp(1500, 330, k), g = ctx.createRadialGradient(540, 860, R * 0.45, 540, 860, R); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(2,3,8,${0.4 + 0.6 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } });
    cue(st, 'whoosh'); cue(st + 0.1, 'slide', { dur: 1.6 }); for (let k = 0; k < 3; k++) cue(st + 0.2 + k * 0.62, 'heartbeat', { gain: 0.6 });
    add({ id: 'S10', at: scary, note: 'he sways, eyes half shut, a silly smile', draw(lt, d, t, blit) {
      reset(); const k = eio(seg(lt, happy - scary - 0.55, happy - scary)); smile.visible = k > 0.02; smile.scale.set(0.4 + 0.75 * k, 0.4 + 0.75 * k, 1); hero.pose({ head: [-6 * k, 8 * Math.sin(lt * 1.3), 9 * Math.sin(lt * 1.7) + 4 * k], spine: [-2, 0, 5 * Math.sin(lt * 1.7)], shL: [6 + 30 * k, 0, 14 + 40 * k], shR: [6 + 30 * k, 0, 14 + 40 * k], elL: 24, elR: 24, lid: lerp(-0.1, 0.24, k), look: [6 * Math.sin(lt * 2), 0] });
      cam.position.copy(lerpV(V3(-0.5, 1.56, 1.75), V3(-0.22, 1.63, 1.05), eio(lt / d))); cam.up.set(0.09 * Math.sin(lt * 1.4), 1, 0); cam.lookAt(0, 1.6, 0); out(t, cam.position.distanceTo(V3(0, 1.64, 0.1)), { aperture: 0.0025 }); blit();
    } });
    cue(scary, 'whoosh'); cue(happy - 0.1, 'sparkle', { dur: 0.7, gain: 0.7 }); }

  // 8 · lights out
  { const st = cut(7), off = Wd('pass', 7) - st;
    add({ id: 'S11', at: st, note: 'knees fold, sits back into the snow, blackout', draw(lt, d, t, blit) {
      reset(); const k = eio(seg(lt, off - 0.75, off + 0.25)); hero.hips.position.y = lerp(0.93, 0.5, k); hero.pose({ hipL: [8 * k, 0, 6], hipR: [8 * k, 0, 6], knL: 112 * k, knR: 112 * k, spine: [24 * k, 0, 6 * k + 4 * Math.sin(lt * 1.8) * (1 - k)], head: [24 * k, 0, 10 * k], shL: [16 * k, 0, 12], shR: [16 * k, 0, 12], elL: 14, elR: 14, lid: lerp(0.2, 1.05, k) }); hero.group.position.y = ground(0, 0) - 0.02 * k;
      cam.position.copy(lerpV(V3(0.9, 1.35, 3.9), V3(0.6, 1.0, 3.2), eio(lt / d))); cam.lookAt(0, lerp(1.05, 0.8, k), 0); out(t, 3.6); blit(); blackout(seg(lt, off - 0.05, off + 0.4));
    } });
    cue(st, 'whoosh'); cue(st + off - 0.05, 'thud'); cue(st, 'wind', { dur: L(8) - st, gain: 0.7 }); }

  // 9 · around two hundred made it: climbers on the crest
  const line = (i, x, z) => { const c = C[i]; c.group.visible = true; c.group.rotation.set(0, 0, 0); c.hips.position.y = 0.93; c.group.position.set(x, ground(x, z), z); return c; };
  { const st = cut(8), made = Wd('wide', 8) - st;
    add({ id: 'S12', at: st, note: 'three climbers on the summit, arms go up', draw(lt, d, t, blit) {
      reset(); hero.group.visible = false; const k = eob(seg(lt, made - 0.1, made + 0.35)); [[-0.66, -0.2], [0.0, 0.12], [0.66, -0.2]].forEach(([x, z], i) => { const c = line(i, x, z), u = clamp(k - i * 0.02, 0, 1.2); c.group.rotation.y = -x * 0.15; c.pose({ shL: [10 + 6 * i, 0, 10 + 142 * u], shR: [10, 0, 10 + 142 * u], elL: 22, elR: 22, head: [-8 * u, 5 * Math.sin(lt * 1.4 + i * 2), 0], spine: [-3 * u, 0, 1.5 * Math.sin(lt * 2 + i)], lid: -0.05 }); });
      const a = lerp(-0.5, 0.05, eio(lt / d)); cam.position.set(Math.sin(a) * 6.4, lerp(0.8, 1.2, lt / d), Math.cos(a) * 6.4); cam.lookAt(0, 1.25, 0); out(t, 6.3); blit();
      pill('ABOUT 200 PEOPLE', 540, 370, eob(seg(lt, Wd('two', 8) - st, Wd('two', 8) - st + 0.3)), '#FFD43B', 'rgba(12,14,20,0.82)', 72);
    } });
    const mid = Wd('right', 8) - 0.06, aw = Wd('wide', 8) - 0.1;
    add({ id: 'S12b', at: mid, note: 'slow pass along the climbers\' faces, no masks', draw(lt, d, t, blit) {
      reset(); hero.group.visible = false; [[-0.6, 0.0], [0.0, 0.05], [0.6, 0.0]].forEach(([x, z], i) => { const c = line(i, x, z); c.pose({ head: [-3, 10 * Math.sin(lt * 1.2 + i * 1.5) - x * 10, 0], shL: [0, 0, 14], shR: [0, 0, 14], spine: [-2, 0, Math.sin(lt * 2 + i)] }); });
      const k = eio(lt / d), x = lerp(-0.75, 0.3, k); vapour(C[1], lt, 1.0, 0.8); cam.fov = 34; cam.position.set(x - 0.35, 1.62, 1.95); cam.lookAt(x + 0.1, 1.6, 0); out(t, 1.9); blit();
    } });
    add({ id: 'S12c', at: aw, note: 'arms up, wide awake', draw(lt, d, t, blit) {
      reset(); hero.group.visible = false; const k = eob(seg(lt, 0.02, 0.42)); [[-0.66, -0.2], [0.0, 0.12], [0.66, -0.2]].forEach(([x, z], i) => { const c = line(i, x, z), u = clamp(k - i * 0.02, 0, 1.2); c.pose({ shL: [10 + 6 * i, 0, 10 + 142 * u], shR: [10, 0, 10 + 142 * u], elL: 22, elR: 22, head: [-8 * u, 5 * Math.sin(lt * 1.4 + i * 2), 0], spine: [-3 * u, 0, 1.5 * Math.sin(lt * 2 + i)], lid: -0.05 }); });
      const a = lerp(0.5, 0.25, eio(lt / d)); cam.fov = 40; cam.position.set(Math.sin(a) * 4.6, 0.7, Math.cos(a) * 4.6); cam.lookAt(0, 1.35, 0); out(t, 4.5); blit();
    } });
    cue(mid, 'whoosh'); cue(st, 'whoosh'); cue(st + made, 'sparkle', { dur: 0.9 }); cue(st, 'wind', { dur: cut(9) - st, gain: 0.7 }); }

  // 10 · the secret: slow climb, then extra red cells
  const built = Wd('built', 9) - 0.35;
  { const st = cut(9);
    add({ id: 'S13', at: st, note: 'climbers trudge up the ridge, WEEK counter', draw(lt, d, t, blit) {
      reset(); hero.group.visible = false; for (let i = 0; i < 3; i++) { const x = 1.0 + i * 0.95 - lt * 0.3, z = 0.9 + i * 0.62 - lt * 0.19, c = line(i, x, z); c.group.rotation.y = -Math.PI / 2 - 0.55; c.walk(lt * 4.2 + i * 1.4, 0.85); c.spine.rotation.x += 0.22; c.group.updateMatrixWorld(true); }
      cam.position.copy(lerpV(V3(-1.6, 1.7, 7.6), V3(-2.1, 1.45, 6.6), eio(lt / d))); cam.lookAt(1.3, 0.75, 0.9); out(t, 6.6); blit();
      const wk = Wd('weeks', 9) - st, n = 1 + Math.min(5, Math.floor(Math.max(0, lt - 0.7) / Math.max(0.2, (wk + 0.4 - 0.7) / 5))); pill(`WEEK ${n}`, 540, 370, eob(seg(lt, 0.6, 0.85)), '#FFD43B', 'rgba(12,14,20,0.82)', 88);
    } });
    cue(st, 'whoosh'); for (let k = 0; st + 0.2 + k * 0.75 < built; k++) cue(st + 0.2 + k * 0.75, 'thud', { gain: 0.3 });
    add({ id: 'S14', at: built, note: 'vessel packed with bright new red cells', draw(lt, d, t, blit) {
      reset(); VS.update(t * 1.25, -lt * 1.9, 0, 0, Math.round(lerp(60, 210, eio(seg(lt, 0.1, d * 0.75))))); cam.position.set(0, 0.05, -lt * 1.9); cam.lookAt(-0.1, 0, -lt * 1.9 - 5); cam.updateProjectionMatrix(); E.render(VS.scene, cam, { ...VL, exposure: 1.15 }); blit(); const w = Wd('red', 9) - built; pill('+ RED BLOOD CELLS', 540, 350, eob(seg(lt, w, w + 0.28)), '#FF8A96', 'rgba(12,14,20,0.82)', 70);
    } });
    cue(built, 'whoosh'); cue(Wd('red', 9), 'pop'); }

  // 11 · the mountain never changed (wide, high), they did (low hero shot); then the camera tips up to the sky the film starts in
  { const st = cut(10), they = Wd('they', 10) - 0.08;
    add({ id: 'S15', at: st, note: 'high wide: the climbers small on the summit, peaks all around', draw(lt, d, t, blit) {
      reset(); hero.group.visible = false; [[-0.6, -0.1], [0.05, 0.15], [0.7, -0.1]].forEach(([x, z], i) => line(i, x, z).pose({ head: [0, 10 * Math.sin(lt + i), 0], shL: [0, 0, 14], shR: [0, 0, 14] }));
      const a = lerp(-0.75, -0.3, eio(lt / d)), R = lerp(17, 13, eio(lt / d)); cam.fov = 44; cam.position.set(Math.sin(a) * R, lerp(5.2, 3.6, eio(lt / d)), Math.cos(a) * R); cam.lookAt(0, 1.1, 0); out(t, R); blit();
    } });
    cue(st, 'whoosh'); cue(st, 'wind', { dur: T.dur - st, gain: 0.7 });
    add({ id: 'S16', at: they, note: 'low hero shot of the climbers; tilt up to the sky = loop', draw(lt, d, t, blit) {
      reset(); hero.group.visible = false; [[-0.55, -0.35], [0.0, 0.1], [0.6, -0.35]].forEach(([x, z], i) => { const c = line(i, x, z); c.group.rotation.y = -x * 0.25; c.pose({ shL: [2, 40, 15], shR: [2, -40, 15], elL: 22, elR: 22, head: [-6, x * 8, 0], spine: [-4, 0, 1.2 * Math.sin(lt * 1.6 + i)] }); }); vapour(C[1], lt, 1.1, 0.8);
      const u = eio(seg(lt, d - 0.55, d)); cam.fov = 38; cam.position.copy(lerpV(V3(-0.5, 0.75, 3.3), V3(-0.25, 0.8, 2.9), eio(clamp(lt / d)))); cam.lookAt(0, 1.3 + u * 5, 0); out(t, 3.0); blit();
    } });
    cue(they, 'slam', { gain: 0.6 }); }
  return { shots: S, cues: CUES };
}

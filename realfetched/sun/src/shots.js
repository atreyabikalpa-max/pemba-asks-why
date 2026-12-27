// THE SUN VANISHED (8-part structure). Sample = lines 0-3.
import * as THREE from 'three';
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { L, Le, Wd, T } from './core/timing.js';
import { camera } from './core/engine.js';
import { Person, loadClips } from './core/person.js';
import * as SP from './core/space.js'; import * as D from './core/deep.js'; import * as N from './core/sun.js'; import { CAP } from './core/captions.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, mixV = (a, b, k) => a.clone().lerp(b, k), ss = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export async function buildShots(E) {
  await Promise.all(['900 80px Inter', '800 40px Inter'].map((f) => document.fonts.load(f)));
  const S = [], CUES = [], cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o }), cam = camera(40); cam.near = 0.02; cam.far = 3000;
  const add = (id, at, note, draw, snd = null) => { S.push({ id, at: Math.max(0, at), note, draw }); if (snd) cue(at, snd, { gain: 0.35 }); };
  await loadClips(['m_idle_neutral_01']);
  const K = await D.kit(E), p = await Person.load('Sports_Male_01', 'm021', { opacity: false }); D.humanize(p, K, { eyes: false }); p.mats.body.sheen = 0; p.mats.body.roughness = 0.62; const B = await N.beach(K, K.env.quarry), SK = await N.space(E, 1), GS = N.shades(p, B.U);
  const scene = new THREE.Scene(), RIG = new THREE.Group(); RIG.add(p.group); p.group.position.y = -0.98; scene.add(B.group, RIG); scene.environment = K.env.quarry;
  const key = new THREE.DirectionalLight('#FFE9CC', 2.9), hemi = new THREE.HemisphereLight('#BFE2FF', '#E8C79A', 0.9), sun = V3(0.42, 0.78, 0.46).normalize(); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -4, near: 0.1, far: 40 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; scene.add(key, key.target, hemi);
  const hand = (t, a = 1) => V3(0.010 * a * (Math.sin(t * 1.3) + 0.5 * Math.sin(t * 3.1 + 1)), 0.009 * a * (Math.sin(t * 1.6 + 1) + 0.5 * Math.sin(t * 3.7)), 0.006 * a * Math.sin(t * 1.9));
  const see = (a, b, f, t = 0, sh = 0) => { cam.fov = f; const h = hand(t, sh); cam.position.copy(a).add(h); cam.lookAt(b.clone().addScaledVector(h, 0.4)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); };
  const HP = () => V3(0, 0, 0).setFromMatrixPosition(p.bones.Head.matrixWorld);
  /** day 0..1 = how much daylight is left */
  const beach = (t, day, sd = sun) => { scene.remove(SK.back); B.group.visible = RIG.visible = true; for (const u of [B.U, GS.userData.u]) { u.uT.value = t; u.uD.value = day; u.uSunOn.value = day; } B.U.uSun.value.copy(sd); key.position.copy(sd).multiplyScalar(14); const n = 1 - day; key.intensity = 2.9 * day + 0.50 * n; key.color.set('#FFE9CC').lerp(new THREE.Color('#7FA6F0'), n); hemi.intensity = 0.9 * day + 0.16 * n; hemi.groundColor.set('#E8C79A').lerp(new THREE.Color('#101828'), n); scene.environmentIntensity = 0.42 * day + 0.05 * n; B.juice.emissiveIntensity = 0.12 * day; B.pour(V3(0, 1, 0), t, false); for (const m of B.shiny) m.envMapIntensity = m.userData.e * (0.06 + 0.94 * day); B.cloth.emissiveIntensity = 0.14 * day; for (const m of B.glow) m.emissiveIntensity = (m === B.glow[0] ? 0.10 : 0.25) * day; B.wind(t); };
  const SMILE = { AU_12_LipCornerPuller: 1.1, MouthSmileLeft: 0.4, MouthSmileRight: 0.4, AU_25_LipsPart: 0.3 }, HUH = { BrowInnerUp: 1.1, BrowOuterUpLeft: 0.9, BrowOuterUpRight: 0.9, JawOpen: 0.20, AU_25_LipsPart: 0.4 }, mixF = (a, b, k) => { const o = {}; for (const q of new Set([...Object.keys(a), ...Object.keys(b)])) o[q] = lerp(a[q] || 0, b[q] || 0, k); return o; };
  /** lying on the lounger, hands behind the head, one foot tapping. up 0..1 = lifts the head to look around */
  const lie = (t, { face = SMILE, up = 0, yaw = 0, dip = null } = {}) => { RIG.position.set(0, 0.46 + 0.003 * Math.sin(t * 1.7), 0.10); RIG.rotation.set(-0.86 + 0.52 * up, 0, 0); p.play([['m_idle_neutral_01', 1 + t]]); p.turn('Neck', 0, yaw * 0.4, 8 - 8 * up); p.turn('Head', 1.5 * Math.sin(t * 1.1), yaw * 0.6 + 1.5 * Math.sin(t * 0.8), 10 - 16 * up); p.face(face); RIG.updateMatrixWorld(true); const iq = RIG.quaternion.clone().invert(), Q = (...v) => V3(...v).applyQuaternion(iq).toArray(), w = 0.05 * Math.sin(t * 5.2) * (1 - up); SP.leg(p, 'L', Q(0.10 + w * 0.5, 0.02, 1), Q(0.02 + w, -0.06, 1)); SP.leg(p, 'R', Q(-0.10 - w * 0.6, 0.55, 0.85), Q(0.02 + w * 0.5, -0.80, 0.62)); const vm = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), dn = (s) => [Q(0.42 * s, -0.82, -0.36), Q(0.10 * s, -0.95, 0.10)], ud = dn(1), uR = dn(-1); SP.arm(p, 'L', vm([0.75, 0.62, -0.05], ud[0], up), vm([-0.72, 0.52, -0.42], ud[1], up)); if (dip) SP.arm(p, 'R', Q(...dip[0]), Q(...dip[1])); else SP.arm(p, 'R', vm([-0.75, 0.62, -0.05], uR[0], up), vm([0.72, 0.52, -0.42], uR[1], up)); RIG.updateMatrixWorld(true); };
  /** put the Sun's reflection where the camera sees it in the lenses */
  const glint = (dx = 0, dy = 0) => { const q = V3(0, 0, 0).setFromMatrixPosition(GS.matrixWorld), n = V3(0, 0, 1).applyQuaternion(GS.getWorldQuaternion(new THREE.Quaternion())), v = cam.position.clone().sub(q).normalize(); GS.userData.u.uSun.value.copy(n.multiplyScalar(2 * n.dot(v)).sub(v)).add(V3(dx, dy, 0)).normalize(); };
  const space = (t, pos, at, fov, set) => { B.group.visible = RIG.visible = false; scene.add(SK.back); see(pos, at, fov); SK.paint(cam, null, (u) => { u.uPos.value.copy(cam.position); u.uT.value = t; u.uS.value.set(0, 0, 0); u.uR.value = 1; u.uK.value = 1; u.uF.value = 0; u.uE.value.set(6, 0, 3); u.uQ.value = 0.5; u.uRot.value = -1.2; u.uShow.value = 0; set && set(u); }); };
  const film = (t, blit, o = {}) => { E.render(scene, cam, { aperture: 0, bloom: 0.2, bloomThreshold: 0.92, vignette: 0.26, warm: 0.01, grain: 0.02, ao: true, ...o, t }); blit(); }, SPC = { bloom: 0.42, bloomThreshold: 0.9, ao: false, vignette: 0.2 };
  const clock = (txt, k, y = 420, col = '#FFFFFF') => { if (k <= 0.01) return; ctx.save(); ctx.globalAlpha = clamp(k); ctx.translate(540, y); const s = 0.9 + 0.1 * k; ctx.scale(s, s); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '900 210px Inter'; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.fillStyle = col; const w = 128, x0 = -(txt.length - 1) * w / 2; [...txt].forEach((c, i) => ctx.fillText(c, x0 + i * w, 0)); ctx.restore(); };
  const ring = (t, k) => { ctx.save(); ctx.translate(540, 900); ctx.rotate(t * 0.12); ctx.globalAlpha = k * 0.9; ctx.strokeStyle = '#FF9A2E'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.shadowColor = '#FF7A10'; ctx.shadowBlur = 34; ctx.setLineDash([46, 40]); ctx.beginPath(); ctx.arc(0, 0, 403 * (0.94 + 0.06 * k), 0, 2 * PI); ctx.stroke(); ctx.restore(); };
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const line = (i) => L(i) - 0.10; CAP.y = 1480;

  // ── 1 HOOK ──
  const van = Wd('vanished', 0) + 0.32;
  add('A1', 0, 'the Sun fills the frame, boiling, and blinks out', (lt, d, t, blit) => { const k = lt / van, g = seg(t, van, van + 0.10), f = Math.max(0, t - van); space(t * 2.2 + 3, V3(0.35 - 0.25 * k, 0.15, 3.9 - 0.95 * eio(clamp(k)) ), V3(0, 0, 0), 42, (u) => { u.uR.value = 1 - 0.93 * g * g; u.uK.value = f > 0 ? 1 - 0.3 * g : 1; if (g >= 1) { u.uF.value = 0.5 + 26 * (f - 0.10); } }); film(t, blit, { ...SPC, bloom: 0.42 * (1 - g) + 0.2 }); });
  cue(0, 'solar', { dur: van + 0.06 }); cue(van + 0.02, 'snuff');
  const but = Wd('but', 0) - 0.08, eight = Wd('for', 0) - 0.05;
  add('A2', but, 'a man sunbathes: nothing has changed for him', (lt, d, t, blit) => { const k = eio(clamp(lt / d)); beach(t, 1); lie(t); see(mixV(V3(1.95, 1.62, 3.5), V3(1.25, 1.42, 2.1), k), mixV(V3(0.02, 0.86, -0.3), V3(0, 0.90, -0.42), k), 46, t, 0.8); film(t, blit); });
  cue(but, 'waves', { dur: eight - but });
  add('A3', eight, 'the last light leaves the empty spot and heads for Earth', (lt, d, t, blit) => { const k = lt / d; space(t, mixV(V3(6.6, 3.0, 10.6), V3(6.4, 2.4, 9.4), eio(k)), V3(3.0, 0.15, -0.9), 50, (u) => { u.uE.value.set(5.3, -0.2, -2.0); u.uQ.value = 0.62; u.uShow.value = 1; u.uF.value = 1.2 + 2.6 * k; u.uRot.value = -1.2 + 0.05 * lt; }); film(t, blit, SPC); clock(mmss(500 - 60 * k), eo(seg(lt, 0.05, 0.3))); }, 'whoosh');

  // ── 2 LEAD ──
  const so = Wd('so', 1) - 0.08;
  add('B1', line(1), 'where the Sun was: gone for one minute', (lt, d, t, blit) => { const k = lt / d; space(t, V3(0.4 - 0.5 * k, 0.2, 4.6 - 0.5 * k), V3(0, 0, 0), 42, (u) => { u.uK.value = 0; u.uStar.value = 1.5; }); film(t, blit, SPC); ring(t, eo(seg(lt, 0.0, 0.25))); clock(mmss(60 - 4 * lt), eo(seg(lt, 0.05, 0.3)), 900, '#FFC35A'); });
  add('B2', so, 'Earth, still in sunlight', (lt, d, t, blit) => { const k = eio(clamp(lt / d)); space(t, mixV(V3(4.05, 0.50, 5.0), V3(4.75, 0.36, 4.55), k), V3(5.95, -0.06, 2.95), 38, (u) => { u.uShow.value = 1; u.uRot.value = -1.2 + 0.06 * lt; u.uStar.value = 1; }); film(t, blit, SPC); }, 'whoosh');

  // ── 3 BODY 1 ──
  const sky = Wd('so', 2) - 0.08, sand = Wd('sand', 2) - 0.22, sUp = V3(0.16, 0.62, -0.77).normalize();
  add('C1', line(2), 'looking up at a Sun that is no longer there', (lt, d, t, blit) => { const k = lt / d; beach(t, 1, sUp); lie(t); see(V3(0.9 + 0.25 * k, 0.95, 1.2 - 0.2 * k), V3(1.45, 4.5 + 0.3 * k, -4.0), 56, t, 1); film(t, blit, { bloom: 0.35, ao: false }); });
  add('C2', sky, 'blue sky over the whole beach', (lt, d, t, blit) => { const k = eio(clamp(lt / d)); beach(t, 1); lie(t); see(mixV(V3(1.7, 2.7, 6.0), V3(1.1, 2.0, 5.0), k), V3(0.45, 1.45 , -3), 58, t, 0.8); film(t, blit); });
  add('C3', sand, 'warm sand at ground level', (lt, d, t, blit) => { const k = lt / d; beach(t, 1); lie(t, { dip: [[-0.62, -0.72, 0.30], [-0.16, -0.78, 0.60]] }); const f = V3(0, 0, 0).setFromMatrixPosition(p.bones.R_Finger2.matrixWorld); f.y -= 0.03; B.pour(f, t, true); see(f.clone().add(mixV(V3(-0.62, 0.16, 0.95), V3(-0.46, 0.10, 0.74), eio(k))), f.clone().add(V3(0.10, 0.03, 0)), 42, t, 0.4); film(t, blit); });

  // ── 4 the light runs out ──
  const out = Wd('out', 3) + 0.12, noon = Wd('and', 3) - 0.08;
  add('D1', line(3), 'the Sun in his glasses goes out', (lt, d, t, blit) => { const day = 1 - ss(seg(t, out, out + 0.16)), h = ss(seg(t, out + 0.18, out + 0.5)); beach(t, day); lie(t, { face: mixF(SMILE, HUH, h) }); const q = HP(), k = eio(clamp(lt / d)); see(q.clone().add(mixV(V3(0.13, 0.22, 0.60), V3(0.05, 0.17, 0.48), k)), q.clone().add(V3(0, 0.072, 0.04)), 30, t, 0.35); glint(0.10, 0.06); film(t, blit); });
  cue(line(2), 'waves', { dur: out - line(2) + 0.1 }); cue(out, 'snuff'); cue(noon, 'waves', { dur: Le(3) - noon + 0.35, gain: 0.8 });
  add('D2', noon, 'midnight at noon: stars over the beach', (lt, d, t, blit) => { const k = eio(clamp(lt / d)); beach(t, 0); lie(t, { face: HUH, up: eio(clamp((lt - 0.05) / 0.75)), yaw: 14 * Math.sin(lt * 1.6) }); see(mixV(V3(1.5, 1.05, 3.3), V3(1.9, 0.75, 4.4), k), mixV(V3(0.05, 1.0, -0.3), V3(0.35, 2.3, -2.5), k), 58, t, 0.8); film(t, blit, { bloom: 0.35, bloomThreshold: 0.7, exposure: 1.5 }); });
  return { shots: S, cues: CUES };
}

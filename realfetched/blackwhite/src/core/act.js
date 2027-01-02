// Acting: motion capture that really walks (feet carry the body), blends between moves, people who look at things, breathe and shake.
import * as THREE from 'three';
import { CLIPS, reach } from './person.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, ss = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, cl = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
const RT = {}; const root = (c) => (RT[c] ||= CLIPS[c].tracks.find((q) => /^Bip0?1\.position$/.test(q.name)));
const at1 = (c, u) => { const T = root(c), n = T.times.length, v = T.values; let i = cl(Math.floor(u / T.times[n - 1] * (n - 1)), 0, n - 2); const k = cl((u - T.times[i]) / (T.times[i + 1] - T.times[i]), 0, 1); return [v[i * 3] + (v[i * 3 + 3] - v[i * 3]) * k, v[i * 3 + 2] + (v[i * 3 + 5] - v[i * 3 + 2]) * k]; };
/** where the clip has carried the body after t seconds (metres, character space), looping clips keep travelling */
export const travel = (c, t, loop = true) => { const d = CLIPS[c].duration; if (!loop) { const a = at1(c, cl(t, 0, d)); return [a[0] / 100, a[1] / 100]; } const n = Math.floor(t / d), a = at1(c, t - n * d), s = at1(c, 0), e = at1(c, d); return [(a[0] + n * (e[0] - s[0])) / 100, (a[1] + n * (e[1] - s[1])) / 100]; };
/** segs: [{ c: clip, at: seconds into the shot, o: clip offset, r: rate, once: no loop, x: crossfade }] ; yaw may be a function of shot time */
export function act(p, segs, lt, { x = 0, z = 0, y = 0, yaw = 0 } = {}) {
  const S = segs.map((s) => (typeof s === 'string' ? { c: s } : s)), Y = typeof yaw === 'function' ? yaw : () => yaw, tm = (s, u) => (s.o ?? 0) + (u - (s.at ?? 0)) * (s.r ?? 1), W = (u) => { const w = S.map((s, i) => (i ? ss((u - s.at) / (s.x ?? 0.32)) : 1)); for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) w[i] *= 1 - w[j]; return w; };
  let X = x, Z = z; const n = Math.max(1, Math.ceil(Math.abs(lt) * 60)), h = lt / n; let pv = S.map((s) => travel(s.c, tm(s, 0), !s.once));
  for (let i = 1; i <= n; i++) { const u = i * h, w = W(u - h / 2), a = Y(u - h / 2); S.forEach((s, k) => { const q = travel(s.c, tm(s, u), !s.once), dx = q[0] - pv[k][0], dz = q[1] - pv[k][1]; pv[k] = q; if (w[k] > 0) { X += (p.k || 1) * w[k] * (dx * Math.cos(a) + dz * Math.sin(a)); Z += (p.k || 1) * w[k] * (-dx * Math.sin(a) + dz * Math.cos(a)); } }); }
  const g = p.group, w = W(lt); g.visible = true; g.position.set(0, y, 0); g.rotation.set(0, Y(lt), 0); p.play(S.map((s, i) => [s.c, s.once ? cl(tm(s, lt), 0, CLIPS[s.c].duration - 1e-3) : tm(s, lt), w[i]]).filter((q) => q[2] > 0.001)); g.updateMatrixWorld(true);
  const b = (p.bones.Root || p.bones.Pelvis).getWorldPosition(V3(0, 0, 0)); g.position.x += X - b.x; g.position.z += Z - b.z; g.updateMatrixWorld(true); return p;
}
const wq = new THREE.Quaternion(), pq = new THREE.Quaternion();
/** rotate a bone about a world axis (radians) */
export function wrot(b, axis, a) { if (!b || !a) return; const R = new THREE.Quaternion().setFromAxisAngle(axis, a); b.getWorldQuaternion(wq); b.parent.getWorldQuaternion(pq); b.quaternion.copy(pq.invert().multiply(R.multiply(wq))); b.updateMatrixWorld(true); }
const pos = (p, b) => p.bones[b].getWorldPosition(V3(0, 0, 0)), eyesOf = (p) => pos(p, 'LEye').add(pos(p, 'REye')).multiplyScalar(0.5), UP = V3(0, 1, 0);
export const heading = (p) => { const f = eyesOf(p).sub(pos(p, 'Head')); return Math.atan2(f.x, f.z); };
/** turn neck, head and eyes towards a world point; w 0..1; the eyes get there first */
export function gaze(p, target, w = 1, { yawMax = 1.15, pitchMax = 0.75, eye = 1 } = {}) {
  if (w <= 0) return; if (p.rp == null) { const f = p.restF || (() => { const q = p.group.quaternion.clone(); return null; })(); p.rp = f ?? 0.66; }
  for (const [b, k] of [['Neck', 0.38], ['Head', 1]]) { const e = eyesOf(p), f = e.clone().sub(pos(p, 'Head')), h = Math.atan2(f.x, f.z), pt = Math.asin(cl(f.y / f.length(), -1, 1)) - p.rp, d = target.clone().sub(e), body = Math.atan2(Math.sin(p.group.rotation.y), Math.cos(p.group.rotation.y)); const want = body + cl(wrap(Math.atan2(d.x, d.z) - body), -yawMax, yawMax), pw = cl(Math.atan2(d.y, Math.hypot(d.x, d.z)), -pitchMax, pitchMax);
    wrot(p.bones[b], UP, wrap(want - h) * k * w); const hh = h + wrap(want - h) * k * w; wrot(p.bones[b], V3(Math.cos(hh), 0, -Math.sin(hh)), -(pw - pt) * k * w); }
  if (eye) for (const b of ['LEye', 'REye']) { const e = pos(p, b), h = heading(p), d = target.clone().sub(e), dy = cl(wrap(Math.atan2(d.x, d.z) - h), -0.42, 0.42); wrot(p.bones[b], UP, dy * eye); }
}
/** bend at the waist/shoulders, radians: fwd > 0 leans forward, roll > 0 leans to the character's left */
export function lean(p, fwd = 0, roll = 0, tw = 0) { const h = p.group.rotation.y, r = V3(Math.cos(h), 0, -Math.sin(h)), f = V3(Math.sin(h), 0, Math.cos(h)); for (const b of ['Spine', 'Spine1', 'Spine2']) { const q = p.bones[b]; if (!q) continue; wrot(q, r, fwd / 3); wrot(q, f, -roll / 3); wrot(q, UP, tw / 3); } }
/** breathing + tiny weight shifts; fear 0..1 adds a tremble and quick shallow breaths */
export function alive(p, t, fear = 0, seed = 0) { const f = lerp(1.6, 5.2, fear), a = lerp(0.010, 0.022, fear); lean(p, a * Math.sin(t * f + seed) + 0.006 * Math.sin(t * 0.7 + seed * 2), 0.010 * Math.sin(t * 0.9 + seed)); if (fear > 0) { wrot(p.bones.Head, UP, fear * 0.010 * Math.sin(t * 47 + seed)); wrot(p.bones.Head, V3(1, 0, 0), fear * 0.007 * Math.sin(t * 59 + seed)); for (const s of ['L', 'R']) wrot(p.bones[s + '_Clavicle'], V3(Math.sin(p.group.rotation.y), 0, Math.cos(p.group.rotation.y)), (s === 'L' ? 1 : -1) * 0.13 * fear); } }
const lerp = (a, b, k) => a + (b - a) * k;
/** face that moves from one expression to the next: [[expr, at], …] */
export function expr(list, lt, d = 0.22) { let o = { ...list[0][0] }; for (let i = 1; i < list.length; i++) { const k = ss((lt - list[i][1]) / d); if (k <= 0) continue; const b = list[i][0], q = {}; for (const n of new Set([...Object.keys(o), ...Object.keys(b)])) q[n] = lerp(o[n] || 0, b[n] || 0, k); o = q; } return o; }
/** point in front of a character: forward, up, right (metres) from the pelvis */
export const front = (p, f, u, r = 0) => { const h = p.group.rotation.y, b = pos(p, 'Pelvis'); return V3(b.x + Math.sin(h) * f - Math.cos(h) * r, p.group.position.y + u, b.z + Math.cos(h) * f + Math.sin(h) * r); };
export { pos, eyesOf, reach };

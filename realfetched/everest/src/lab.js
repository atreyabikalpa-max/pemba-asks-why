import * as THREE from 'three';
import { makeEngine, camera } from './core/engine.js';
import { Person, loadClips, CLIPS, climberKit } from './core/person.js';
import { everest, WAIT } from './core/everest.js';
export async function lab(GL, OP) {
  GL.width = 810; GL.height = 1440; const E = makeEngine(GL, { w: 810, h: 1440, samples: 0 });
  await loadClips(['m_idle_look_around_01', 'm_idle_nervous_01', 'm_idle_drunk_01', 'm_idle_cough_01', 'm_idle_shake_arms_01', 'm_idle_neutral_01', 'm_idle_nervous_02', 'm_idle_breathe_01', 'm_sit_chair_idle_relaxed_01', 'm_crouch_in']);
  const p = await Person.load('Male_Adult_01', 'm002'); const M = everest(E); await Promise.all(WAIT); M.scene.add(p.group); const C = await Promise.all([Person.load('Medical_Male_02', 'm154', { color: 'red.jpg' }), Person.load('Medical_Female_03', 'f154', { color: 'amber.jpg' }), Person.load('Medical_Male_02', 'm154', { color: 'blue.jpg' })]); C.forEach((c, i) => { climberKit(c, [{}, { hat: '#24407A', band: '#F2F2EC', pack: '#5A2430' }, { hat: '#2B2E36', band: '#E8A21C', pack: '#3B4A33' }][i]); c.group.position.x = (i - 1) * 0.75; M.scene.add(c.group); }); OP.C = C.map((c) => c.info); window.P = p; window.CLIPS = CLIPS; window.THREE = THREE;
  const box = new THREE.Box3().setFromObject(p.model); OP.info = { meshes: p.info, bones: Object.keys(p.bones), box: [box.min.toArray(), box.max.toArray()], morphs: p.meshes.map((c) => Object.keys(c.morphTargetDictionary || {}))[0], clips: Object.fromEntries(Object.entries(CLIPS).map(([k, c]) => [k, [c.duration, c.tracks.length, c.tracks.slice(0, 3).map((t) => t.name)]])), scale: p.model.scale.toArray() };
  const cam = camera(32); cam.far = 900;
  const V = window.VIEW = { clip: 'm_idle_look_around_01', at: [0, 0.95, 0], pos: [0.9, 1.3, 3.9], face: {}, s: 1, fov: 32 };
  OP.frame = (t) => { p.group.visible = !V.crew; C.forEach((c) => { c.group.visible = !!V.crew; if (V.crew) c.play([['m_idle_neutral_01', t]]); }); if (V.clip) p.play([[V.clip, t]]); p.face(V.face); cam.fov = V.fov; cam.position.set(...V.pos); cam.lookAt(...V.at); cam.updateProjectionMatrix(); M.update(t); E.render(M.scene, cam, { aperture: 0, bloom: 0.12, bloomThreshold: 0.95, vignette: 0.2, warm: 0 }); return GL.toDataURL('image/jpeg', 0.93); };
  OP.duration = () => 1; OP.ready = true;
}

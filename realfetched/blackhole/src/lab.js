import * as THREE from 'three';
import { makeEngine, camera } from './core/engine.js';
import { Person, loadClips } from './core/person.js';
import * as SP from './core/space.js';
export async function lab(GL, OP) {
  GL.width = 540; GL.height = 960; const E = makeEngine(GL, { w: 540, h: 960, samples: 0 }), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  await loadClips(['m_wave_01', 'm_idle_neutral_01', 'f_idle_neutral_01']);
  const he = await Person.load('Male_Adult_13', 'm010', { opacity: false }), she = await Person.load('Medical_Female_03', 'f154', { color: 'amber.jpg' });
  SP.spaceSuit(he, {}); SP.spaceSuit(she, { main: '#E9E6DF', accent: '#1F8FD6', wear: 0.5 }); const BH = SP.blackHole(E, 0.7), S = SP.spaceScene(SP.spaceEnv(E)), ship = SP.shipDeck(); S.scene.add(BH.back, he.group, she.group, ship); window.OPB = he.bones;
  const cam = camera(32); cam.far = 200;
  OP.frame = (t) => { const k = Math.round(t); let t0 = performance.now(); he.group.visible = k !== 3 && k !== 5; she.group.visible = k === 3; ship.visible = k !== 3; he.play([['m_idle_neutral_01', 1]]); he.face({ EyeWideLeft: 1, EyeWideRight: 1, BrowInnerUp: 1, JawOpen: 0.25 }); he.group.rotation.y = Math.PI; he.group.position.set(0, 0, 0.6);
    she.play([['m_wave_01', 1.2]]); she.face({ MouthSmileLeft: 0.7, MouthSmileRight: 0.7 }); let R = V3(0, 1.6, 22), L = {};
    const C = [[[0.25, 1.62, -0.75], [0, 1.6, 0.6], 30], [[1.6, 1.5, -3.0], [0, 0.95, 0.6], 34], [[-0.55, 1.9, 2.6], [0.2, 1.35, -4], 40], [[0.7, 1.2, 3.2], [0, 1.0, 0], 34], [[0, 1.7, 2.2], [0, 1.5, 0.6], 34], [[0, 2, 0], [0, 2, -5], 50]][k];
    if (k === 5) R = V3(0, 2.2, 13); cam.fov = C[2]; cam.position.set(...C[0]); cam.lookAt(...C[1]); cam.updateProjectionMatrix(); BH.paint(cam, R, 2); E.render(S.scene, cam, { aperture: 0, bloom: 0.45, bloomThreshold: 0.8, vignette: 0.3, warm: 0 }); const u = GL.toDataURL('image/jpeg', 0.93); console.error('ms', k, performance.now() - t0); return u; };
  OP.duration = () => 9; OP.ready = true; OP.info = Object.keys(he.bones);
}

import * as THREE from 'three';
import { makeEngine, camera } from './core/engine.js';
import { Person, loadClips, reach } from './core/person.js';
import * as X from './core/xmas.js';
export async function lab(GL, OP) {
  GL.width = 540; GL.height = 960; const E = makeEngine(GL, { w: 540, h: 960, samples: 0 }), V3 = (x, y, z) => new THREE.Vector3(x, y, z); await loadClips(['m_sit_chair_idle_relaxed_01', 'm_idle_neutral_01']);
  const p = await Person.load('Male_Adult_03', 'm004'); X.santa(p); const N = X.nightScene(), T = X.team(), S = X.sky(), Vv = X.village(), sn = X.snow(), P = X.plasma(); N.scene.add(S, T, Vv, sn, P); T.add(p.group); p.group.position.set(0, 0.26, -0.24);
  const G = X.globe(await new THREE.TextureLoader().loadAsync('assets/land.png')); G.position.set(0, 60, 0); N.scene.add(G);
  const cam = camera(32); cam.far = 200; cam.updateProjectionMatrix();
  OP.frame = (t) => { const k = Math.round(t); T.position.y = k === 1 || k === 0 || k === 5 ? 9 : 7.4; P.position.y = T.position.y; T.userData.pose(0.5); p.play([['m_sit_chair_idle_relaxed_01', 1]]); p.face({ MouthSmileLeft: 0.8, MouthSmileRight: 0.8, CheekSquintLeft: 0.6, CheekSquintRight: 0.6 }); T.updateMatrixWorld(true); reach(p, 'L', V3(0.16, T.position.y + 1.22, 0.36), 1, V3(0.6, -0.8, 0)); reach(p, 'R', V3(-0.16, T.position.y + 1.22, 0.36), 1, V3(-0.6, -0.8, 0)); P.userData.set(1, k === 4 ? 1 : 0);
    const y = T.position.y, C = [[[0.35, y + 1.75, 1.7], [0, y + 1.42, -0.1], 26], [[4.6, y + 2.0, 4.2], [0, y + 0.95, 0.6], 34], [[7.5, y + 3.2, 15], [0, y - 0.5, 4], 42], [[1.1, y + 1.7, 12.1], [0, y + 1.35, 10.6], 30], [[9, y + 1, 17], [0, y + 1, 2], 46], [[0, 60, 4.2], [0, 60, 0], 34], [[0.5, 3.4, -13], [0, 4.4, 0], 52]][k]; cam.fov = C[2]; cam.position.set(...C[0]); cam.lookAt(...C[1]); cam.updateProjectionMatrix(); S.position.copy(cam.position); sn.material.uniforms.uC.value.set(cam.position.x, cam.position.y - 6, cam.position.z); N.key.target.position.set(0, y, 3); N.key.position.set(-4, y + 6, 9); const t0 = performance.now(); E.render(N.scene, cam, { aperture: 0, bloom: 0.35, bloomThreshold: 0.85, vignette: 0.3, warm: 0 }); const u = GL.toDataURL('image/jpeg', 0.93); console.error('ms', k, performance.now() - t0, Object.keys(p.bones).filter((b) => /Spine|Pel/.test(b)).join()); return u; };
  OP.duration = () => 9; OP.ready = true;
}

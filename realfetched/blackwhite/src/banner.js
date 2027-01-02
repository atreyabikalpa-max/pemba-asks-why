import * as THREE from 'three';
import { makeEngine, camera } from './core/engine.js';
import { Person, loadClips } from './core/person.js';
import * as SP from './core/space.js';
export async function banner(GL, w, h, OP) {
  GL.width = w; GL.height = h; const E = makeEngine(GL, { w, h, samples: 0 }), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  await loadClips(['m_wave_01', 'm_idle_neutral_01']); const he = await Person.load('Male_Adult_13', 'm010', { opacity: false }); he.mats.head.sheen = 0.05; SP.spaceSuit(he, { cap: true });
  const BH = SP.blackHole(E, 1), S = SP.spaceScene(SP.spaceEnv(E)), RIG = new THREE.Group(); S.scene.add(BH.back, RIG); RIG.add(he.group); he.group.position.set(0, -0.98, 0);
  he.play([['m_idle_neutral_01', 1]]); he.face({ JawOpen: 0.42, EyeWideLeft: 2, EyeWideRight: 2, BrowInnerUp: 1.4, BrowOuterUpLeft: 1.2, BrowOuterUpRight: 1.2 });
  RIG.position.set(1.0, -0.17, 0); RIG.scale.setScalar(0.85); RIG.rotation.set(-0.12, -0.38, -0.2, 'YXZ'); RIG.updateMatrixWorld(true);
  SP.leg(he, 'L', [0.25, -1, 0.4], [0.12, -1, -0.5]); SP.leg(he, 'R', [-0.25, -1, 0.05], [-0.12, -1, -0.8]); SP.arm(he, 'L', [1, 0.35, 0.25], [0.7, 0.7, 0.45]); SP.arm(he, 'R', [-1, 0.2, 0.25], [-0.8, 0.5, 0.45]);
  S.rim.intensity = 2.6; S.front.intensity = 1.5; const cam = camera(30); cam.aspect = w / h; cam.far = 200; cam.position.set(0, 0.1, 6.6); cam.lookAt(0, 0.0, 0); cam.updateProjectionMatrix();
  const R = V3(-4.2, 2.1, 20); he.gl.uniforms.uB.value.copy(R).negate().normalize(); he.gl.uniforms.uK.value = 0.3; BH.paint(cam, R, 6, {}); E.render(S.scene, cam, { aperture: 0, bloom: 0.2, bloomThreshold: 0.92, vignette: 0.2, warm: 0, exposure: 1.02 });
  OP.frame = () => GL.toDataURL('image/jpeg', 0.95); OP.duration = () => 1; OP.ready = true;
}

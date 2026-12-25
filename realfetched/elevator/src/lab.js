import * as THREE from 'three';
import { makeEngine, camera } from './core/engine.js';
import { Person, loadClips, reach } from './core/person.js';
import * as X from './core/lift.js';
import { globe } from './core/xmas.js';
export async function lab(GL, OP) {
  GL.width = 540; GL.height = 960; const E = makeEngine(GL, { w: 540, h: 960, samples: 0 }), V3 = X.V3; await loadClips(['f_idle_neutral_01']);
  const p = await Person.load('Business_Female_04', 'f020'); const N = X.liftScene(E.envMap), S = N.scene, C = X.car(), W = X.shaft(), sea = X.sea(), core = X.core(), mi = X.mine(); S.add(p.group, C, W, sea, core, mi); mi.position.set(0, -0.2, -4.4);
  const G = new THREE.Scene(), cut = X.cutaway(globe(await new THREE.TextureLoader().loadAsync('assets/land.png'))); G.add(cut); G.background = new THREE.Color('#02040A'); cut.rotation.set(0.35, -0.45, 0);
  const cam = camera(32); cam.far = 200;
  OP.frame = (t) => { const k = Math.round(t); sea.visible = k === 6; core.visible = k === 7; mi.visible = k === 3; W.visible = k < 6; W.userData.u.uH.value.y = k === 3 ? -0.2 : -999; S.background = new THREE.Color('#340903'); const ly = [0, 0, 0, 1, 3, 2, 4, 5, 0][k]; W.userData.set({ a: ly, b: ly, t: 1, scroll: 3 }); p.group.position.set(0.12, 0, k < 3 ? 0.30 : -0.1); p.group.rotation.set(0, k < 3 ? 1.25 : 0, 0); p.play([['f_idle_neutral_01', 1 + k * 0.1]]); p.face({ EyeWideLeft: 0.6, EyeWideRight: 0.6, BrowInnerUp: 0.6, JawOpen: 0.15 }); p.group.updateMatrixWorld(true);
    if (k < 3) { reach(p, 'R', V3(0.80, 1.14, 0.44), 1, V3(-0.2, -1, 0.6)); p.turn('R_Hand', [90, -90, 180][k], 0, 0); X.point(p, 'R'); }
    core.position.set(0, -11, 0); sea.position.y = -3;
    const Q = [[[0.42, 1.18, 0.62], [1.05, 1.10, 0.42], 50], [[0.42, 1.18, 0.62], [1.05, 1.10, 0.42], 50], [[0.30, 1.05, 1.25], [0.80, 1.28, 0.2], 52], [[0.5, 1.7, 4.2], [0, 1.35, 0], 40], [[-0.6, 1.5, 2.6], [0, 1.4, 0], 40], [[-0.6, 1.5, 2.6], [0, 1.4, 0], 40], [[5, 3, 13], [0, 0, 0], 42], [[0.3, 2.6, 0.9], [0, 0, -0.1], 70], [[0, 0, 5], [0, 0, 0], 30]][k]; cam.fov = Q[2]; cam.position.set(...Q[0]); cam.lookAt(...Q[1]); cam.updateProjectionMatrix(); core.userData.halo.quaternion.copy(cam.quaternion); E.render(k === 8 ? G : S, cam, { aperture: 0, bloom: 0.2, bloomThreshold: 0.9, vignette: 0.3, warm: 0, exposure: 0.95 }); return GL.toDataURL('image/jpeg', 0.93); };
  OP.duration = () => 9; OP.ready = true;
}

import * as THREE from 'three';
import { makeEngine, camera } from './core/engine.js';
import { Person, loadClips } from './core/person.js';
import { everest, WAIT } from './core/everest.js';
import { sofa } from './core/places.js';
export async function banner(GL, w, h, OP) {
  GL.width = w; GL.height = h; const E = makeEngine(GL, { w, h, samples: 0 }), M = everest(E); await loadClips(['m_sit_stand_up_chair_01']); const p = await Person.load('Male_Adult_01', 'm002'); await Promise.all(WAIT); M.scene.add(p.group);
  const c = sofa(), X = 0; M.flags.visible = false; c.scale.setScalar(1); c.position.set(X, 0.0, -0.55); c.rotation.y = -0.25; M.scene.add(c); p.group.position.set(X - 0.03, 0.0, -0.42); p.group.rotation.y = -0.25; const G = new THREE.Group(); 
  p.play([['m_sit_stand_up_chair_01', 0.3]]); p.turn('Head', 0, 0, -10); p.face({ JawOpen: 0.5, EyeWideLeft: 1.3, EyeWideRight: 1.3, BrowInnerUp: 1.3, BrowOuterUpLeft: 0.8, BrowOuterUpRight: 0.8 });
  
  const cam = camera(25); cam.aspect = w / h; cam.far = 1500; cam.position.set(-1.75, 1.15, 11.6); cam.lookAt(-1.75, 0.80, 0); cam.updateProjectionMatrix(); M.update(1.3); E.render(M.scene, cam, { aperture: 0, bloom: 0.14, bloomThreshold: 0.95, vignette: 0.15, exposure: 0.97, warm: 0, grain: 0 });
  OP.frame = () => GL.toDataURL('image/jpeg', 0.95); OP.duration = () => 1; OP.ready = true;
}

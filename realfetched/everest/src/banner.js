import * as THREE from 'three';
import { makeEngine, camera } from './core/engine.js';
import { Human } from './core/human.js';
import { everest, WAIT } from './core/everest.js';
export async function banner(GL, w, h, OP) {
  GL.width = w; GL.height = h; const E = makeEngine(GL, { w, h, samples: 0 }), M = everest(E); await Promise.all(WAIT);
  const m = new Human({ shirt: '#F0B429', stripe: '#FFFFFF', pants: '#2F4468', shoes: '#C73A32' }); M.scene.add(m.group); m.group.scale.setScalar(0.72); m.group.position.set(2.12, 1.66, 0); m.group.rotation.set(0.1, -0.35, -0.22);
  m.pose({ hipL: [48, 0, 10], hipR: [-14, 0, 10], knL: 55, knR: 62, spine: [-8, 0, 0], head: [8, -8, 6], shL: [40, 0, 118], shR: [30, 0, 112], elL: 22, elR: 30, lid: -0.4, look: [-6, -6], mouth: 1 });
  const cam = camera(40); cam.aspect = w / h; cam.far = 900; cam.position.set(0.6, 1.0, 6.4); cam.lookAt(0.6, 2.25, 0); cam.updateProjectionMatrix(); M.update(1.3); E.render(M.scene, cam, { aperture: 0, bloom: 0.14, bloomThreshold: 0.95, vignette: 0.15, exposure: 0.95, warm: 0, grain: 0 });
  OP.frame = () => GL.toDataURL('image/jpeg', 0.95); OP.duration = () => 1; OP.ready = true;
}

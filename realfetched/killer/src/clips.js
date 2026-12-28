import * as THREE from 'three';
import { makeEngine, camera, lightRig } from './core/engine.js';
import { Person, loadClips, CLIPS } from './core/person.js';
export async function lab(GL, OP) {
  const N = new URLSearchParams(location.search).get('clips').split(','); GL.width = 200; GL.height = 300; const E = makeEngine(GL, { w: 200, h: 300, samples: 0 }); await loadClips(N);
  const p = await Person.load('Male_Adult_01', 'm002'), S = new THREE.Scene(); S.background = new THREE.Color('#9ab'); S.environment = E.envMap; S.environmentIntensity = 0.5; lightRig(S); S.add(p.group); const g = new THREE.GridHelper(4, 8); S.add(g);
  const cam = camera(32); cam.aspect = 2 / 3; const cv = document.getElementById('cv'), c = cv.getContext('2d'); cv.width = 200 * 12; cv.height = 300 * N.length;
  OP.frame = () => { N.forEach((n, j) => { for (let i = 0; i < 12; i++) { const t = CLIPS[n].duration * i / 12; p.play([[n, t]]); cam.position.set(1.4, 1.3, 3.8); cam.lookAt(0, 0.92, 0); cam.updateProjectionMatrix(); E.render(S, cam, { aperture: 0, bloom: 0 }); c.drawImage(GL, i * 200, j * 300); c.fillStyle = '#000'; c.font = '700 17px sans-serif'; c.fillText(i ? t.toFixed(1) : n + ' ' + CLIPS[n].duration.toFixed(1), i * 200 + 4, j * 300 + 18); } }); return cv.toDataURL('image/jpeg', 0.85); };
  OP.duration = () => 1; OP.ready = true;
}

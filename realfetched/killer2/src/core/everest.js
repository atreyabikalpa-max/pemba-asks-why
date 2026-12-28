// The summit of Everest: wind-carved snow crest and exposed rock above a sea of clouds, sharp neighbouring peaks, high-altitude sky with
// sun and cirrus, prayer flags, ropes, old oxygen bottles, footprints, blowing snow. Surfaces: CC0 scans (assets/LICENSE.txt). Summit = origin.
import * as THREE from 'three';
import { noise3 } from './sdf.js';
import { lightRig } from './engine.js';
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fbm = (x, z, o = 4, s0 = 7.7) => { let s = 0, a = 1, f = 1; for (let i = 0; i < o; i++) { s += a * noise3(x * f, s0 + i * 3, z * f); a *= 0.5; f *= 2.05; } return s; };
/** ridged multifractal: sharp crests, detail gathers on the ridges, calm valleys */
const ridged = (x, z, o = 7) => { let s = 0, a = 0.5, f = 1, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(noise3(x * f + 11 * i, 2.2 + i * 5, z * f - 7 * i)) * 1.35; n = Math.max(0, n); n *= n * w; w = Math.min(1, Math.max(0, n * 1.9)); s += a * n; a *= 0.5; f *= 2.07; } return s; };
/** ground height near the summit: a small flat crest falling away steeply */
export const ground = (x, z) => { const r = Math.hypot(x * (x > 0 ? 0.62 : 1), z), flat = Math.max(0, r - 1.5); return -0.5 * Math.pow(flat, 1.35) + 0.05 * fbm(x * 0.9, z * 0.9, 3) * Math.min(1, r) + 0.35 * fbm(x * 0.35, z * 0.35) * ss(2, 7, r); };
const STEPS = []; for (let i = 0; i < 16; i++) { const s = i * 0.42 + 0.5; STEPS.push([s * 0.93 + (i % 2 ? 0.09 : -0.09) * 0.5, s * 0.52 + 0.35 + (i % 2 ? -0.1 : 0.1), 0.6]); }
/** what you see: ground + wind ripples (sastrugi), footprints, broken rock on the flanks. Feet stand on ground(), so ripples stay small near 0 */
const surface = (x, z) => { const r = Math.hypot(x, z); let y = ground(x, z); const u = x * 0.9 + z * 0.42, v = z * 0.9 - x * 0.42;
  y += (0.022 + 0.05 * ss(1, 4, r)) * (1 - Math.abs(noise3(u * 0.8, 4, v * 3.4 + 0.6 * noise3(u, 9, v))) * 2) * ss(0.35, 1.3, r);
  const cr = ss(2.2, 5, r); if (cr > 0) y += cr * (0.75 * (ridged(x * 0.23 + 3, z * 0.23, 5) - 0.42) + 0.1 * noise3(x * 2.2, 5, z * 2.2));
  for (const [fx, fz, a] of STEPS) { const dx = (x - fx), dz = (z - fz), c = Math.cos(a), s = Math.sin(a), p = (dx * c + dz * s) / 0.15, q = (dz * c - dx * s) / 0.065, d = p * p + q * q; if (d < 5) y += -0.05 * Math.exp(-d * d * 0.8) + 0.014 * Math.exp(-(d - 1.9) * (d - 1.9) * 2.2); }
  return y; };
/** resolves when the scanned surfaces are loaded: main.js waits for it */ export const WAIT = [];
const TL = new THREE.TextureLoader(), load = (f, srgb) => { let t; WAIT.push(new Promise((ok, no) => { t = TL.load('assets/' + f, ok, undefined, () => no(new Error('texture ' + f))); })); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
/** rock + snow, mixed per pixel by slope, with scanned colour and relief projected from three sides (so cliffs never stretch) */
function terrainMat({ scale, snowLo, snowHi, haze = 0, relief = 1, floor = -1e5, big = 0.1 }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  const U = { sA: { value: TEX.sA }, sN: { value: TEX.sN }, rA: { value: TEX.rA }, rN: { value: TEX.rN }, uSun: { value: SUN } };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP; varying vec3 wN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP = (modelMatrix * vec4(position, 1.0)).xyz; wN = normalize(mat3(modelMatrix) * normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 wP; varying vec3 wN; uniform sampler2D sA, sN, rA, rN; uniform vec3 uSun; float gSnow;
      float hh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      vec3 tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t, p.zy).rgb * w.x + texture2D(t, p.xz).rgb * w.y + texture2D(t, p.xy).rgb * w.z; }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gw = pow(abs(normalize(wN)), vec3(5.0)); gw /= gw.x + gw.y + gw.z; vec3 gp = wP * ${scale.toFixed(4)};
      float n1 = vn(wP * ${big.toFixed(4)}), n2 = vn(wP * ${(big * 5.3).toFixed(4)}), n3 = vn(wP * ${(big * 23).toFixed(4)});
      gSnow = smoothstep(${snowLo.toFixed(3)}, ${snowHi.toFixed(3)}, normalize(wN).y + 0.20 * (n1 - 0.5) + 0.20 * (n2 - 0.5) + 0.14 * (n3 - 0.5)); gSnow *= smoothstep(${floor.toFixed(1)}, ${(floor + 24).toFixed(1)}, wP.y + 14.0 * (n1 - 0.5));
      vec3 rk = tri(rA, gp, gw) * mix(vec3(0.42,0.39,0.40), vec3(0.78,0.66,0.52), smoothstep(0.42, 0.6, vn(vec3(wP.x * ${(big * 0.7).toFixed(4)}, wP.y * ${(big * 6).toFixed(4)}, wP.z * ${(big * 0.7).toFixed(4)})))) * (0.62 + 0.6 * n2);
      vec3 sw = mix(vec3(0.50,0.61,0.78), vec3(0.80,0.85,0.92), smoothstep(0.25, 0.8, tri(sA, gp * 0.8, gw).g)) * (0.84 + 0.2 * n2);
      diffuseColor.rgb = mix(rk, sw, gSnow);`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 a = mix(tri(rN, gp, gw), tri(sN, gp * 0.8, gw), gSnow) * 2.0 - 1.0; float k = ${relief.toFixed(2)} * mix(1.0, 0.95, gSnow); vec3 wn = normalize(wN);
        vec3 wd = wn + k * (gw.y * vec3(a.x, 0.0, -a.y) + gw.x * vec3(0.0, a.y, a.x) + gw.z * vec3(a.x, a.y, 0.0)); normal = normalize((viewMatrix * vec4(normalize(wd), 0.0)).xyz); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += gSnow * vec3(0.012, 0.035, 0.085);')
    .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { float dd = distance(cameraPosition, wP); float g = 1.0 - exp(-dd * ${haze.toFixed(5)}); g = clamp(g + ${haze > 0 ? '0.55' : '0.0'} * smoothstep(-14.0, -46.0, wP.y) * smoothstep(20.0, 90.0, dd), 0.0, 0.97); float su = pow(max(dot(normalize(wP - cameraPosition), uSun), 0.0), 6.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(0.40,0.60,0.88), vec3(1.0,0.90,0.76), su * 0.7), g); }`);
  }; m.customProgramCacheKey = () => JSON.stringify([scale, snowLo, snowHi, haze, relief, floor, big]); return m; }
let TEX; const SUN = new THREE.Vector3(4.4, 3.0, 2.0).normalize();
const NOISE = `float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float vn(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); } float fb(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = mat2(1.6,1.2,-1.2,1.6) * p; a *= 0.5; } return s; }`;
export function everest(E) {
  TEX ||= { sA: load('snow_pack_albedo.jpg', true), sN: load('snow_pack_nor_gl.jpg'), rA: load('alpine_granite_albedo.jpg', true), rN: load('alpine_granite_nor_gl.jpg') };
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = 0.24;
  const skyU = { uT: { value: 0 }, uSun: { value: SUN } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(780, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 p; uniform float uT; uniform vec3 uSun; ${NOISE}
      void main(){ vec3 d = normalize(p); float h = d.y; vec3 k = mix(vec3(0.47,0.70,0.93), vec3(0.09,0.29,0.68), smoothstep(-0.02, 0.17, h)); k = mix(k, vec3(0.012,0.055,0.22), smoothstep(0.12, 0.62, h));
        float s = max(dot(d, uSun), 0.0); k += vec3(1.0,0.86,0.66) * (0.35 * pow(s, 8.0) + 0.6 * pow(s, 60.0)) + vec3(9.0,8.4,7.4) * smoothstep(0.9992, 0.9997, s);
        if (h > 0.015) { vec2 q = d.xz / (h + 0.16); float w = fb(vec2(q.x * 0.55 + uT * 0.012, q.y * 2.3) + 1.5 * fb(q * 0.6)); float c = smoothstep(0.62, 1.02, w) * smoothstep(0.015, 0.14, h) * smoothstep(0.85, 0.35, h); k = mix(k, vec3(0.93,0.96,1.0), c * 0.62); }
        gl_FragColor = vec4(k, 1.0); }` })); sky.frustumCulled = false; scene.add(sky);
  const shape = (geo, h) => { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, h(P.getX(i), P.getZ(i))); geo.computeVertexNormals(); return geo; };
  // near summit: fine in the middle, coarser outward
  const ng = new THREE.PlaneGeometry(2, 2, 380, 380).rotateX(-Math.PI / 2), NP = ng.attributes.position; for (let i = 0; i < NP.count; i++) { const w = (v) => Math.sign(v) * (5 * Math.abs(v) + 19 * Math.pow(Math.abs(v), 3)); NP.setXYZ(i, w(NP.getX(i)), 0, w(NP.getZ(i))); }
  const near = new THREE.Mesh(shape(ng, surface), terrainMat({ scale: 0.42, snowLo: 0.42, snowHi: 0.66, relief: 1.0, big: 0.55 })); near.receiveShadow = true; near.castShadow = false; scene.add(near);
  // the Himalaya: ridges with named-size neighbours standing out of the cloud
  const PK = [[-120, -190, 74, 120], [95, -165, 58, 95], [205, -260, 78, 130], [-255, -120, 70, 130], [-30, -330, 88, 150], [-190, 130, 60, 110], [160, 170, 58, 110], [300, -60, 66, 120], [40, 270, 62, 130]];
  const farH = (x, z) => { const r = Math.hypot(x, z), wx = x + 16 * noise3(x * 0.013, 1, z * 0.013), wz = z + 16 * noise3(x * 0.013, 8, z * 0.013); const R = ridged(wx * 0.0125, wz * 0.0125, 8); let y = -92 + 52 * R;
    for (const [px, pz, h, w] of PK) { const dx = wx - px, dz = wz - pz, d = Math.hypot(dx, dz) / w, a = Math.atan2(dz, dx); if (d < 1) { const arete = 1 - 0.34 * Math.pow(Math.abs(Math.sin(a * 1.5 + px)), 0.7); y += h * Math.pow(1 - d, 1.05) * arete * (0.78 + 0.34 * R); } }
    return Math.min(y, -4 + 0.10 * r) * ss(14, 60, r) - 95 * (1 - ss(14, 60, r)); };
  const far = new THREE.Mesh(shape(new THREE.PlaneGeometry(900, 900, 560, 560).rotateX(-Math.PI / 2), farH), terrainMat({ scale: 0.045, snowLo: 0.40, snowHi: 0.72, haze: 0.0015, relief: 1.35, floor: -70, big: 0.05 })); scene.add(far);
  // sea of clouds: billowed surface, soft shading, edges melt into the mountains
  const bil = (x, z) => { let s = 0, a = 1, f = 1; for (let i = 0; i < 6; i++) { s += a * (1 - Math.pow(Math.abs(noise3(x * f, 3 + i * 4, z * f)) * 1.5, 0.9)); a *= 0.5; f *= 2.15; } return s; };
  const cg = shape(new THREE.PlaneGeometry(1500, 1500, 420, 420).rotateX(-Math.PI / 2), (x, z) => -52 + 8.5 * (bil(x * 0.017, z * 0.017) - 1.1) + 7 * noise3(x * 0.005, 2, z * 0.005));
  const cloudU = { uSun: { value: SUN }, uT: skyU.uT };
  const clouds = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: cloudU, vertexShader: 'varying vec3 w, n; void main(){ w = position; n = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 w, n; uniform vec3 uSun; uniform float uT; ${NOISE}
      void main(){ vec3 v = w - cameraPosition; float dd = length(v); v /= dd; float f = fb(w.xz * 0.16 + uT * 0.02), g = fb(w.xz * 0.6); vec3 N = normalize(n + 0.55 * vec3(f - 0.5, 0.0, g - 0.5)); float l = dot(N, uSun) * 0.5 + 0.5; l = pow(l, 1.6); float ao = smoothstep(-62.0, -42.0, w.y);
        vec3 c = mix(vec3(0.36,0.52,0.80), vec3(1.0,0.965,0.91), clamp(l * 1.25, 0.0, 1.0)); c *= mix(0.72, 1.06, ao); c += 0.12 * pow(max(dot(v, uSun), 0.0), 5.0); c = mix(c, vec3(0.62,0.79,0.95), 1.0 - exp(-dd * 0.0021)); gl_FragColor = vec4(c, 1.0); }` })); scene.add(clouds);
  const rig = lightRig(scene, { key: '#FFE9CC', keyI: 5.2, keyPos: [4.4, 3.0, 2.0], rimCol: '#BFDCFF', rimI: 1.3, sky: '#6FA6FF', ground: '#C9DBF8', hemiI: 0.55, shadowBox: 4, target: [0, 0.7, 0] });
  const std = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.7, ...o }), put = (m, x, z, dy = 0) => { m.position.set(x, surface(x, z) + dy, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  // prayer flags on a pole, with an old string of them heaped in the snow
  const flags = new THREE.Group(); scene.add(flags); const cols = ['#2B63C9', '#F4F4F0', '#D5313B', '#2E9A55', '#F2C230'], F = [];
  const flagTex = cols.map((c, k) => { const v = document.createElement('canvas'); v.width = v.height = 128; const x = v.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 128, 128); x.globalAlpha = 0.5; x.fillStyle = k === 1 ? '#444' : '#111'; x.fillRect(12, 12, 104, 3); x.fillRect(12, 113, 104, 3); x.fillRect(12, 12, 3, 104); x.fillRect(113, 12, 3, 104); x.beginPath(); x.arc(64, 60, 19, 0, 7); x.lineWidth = 4; x.stroke(); for (let r = 0; r < 9; r++) for (let i = 0; i < 16; i++) if (rnd(r * 31 + i + k * 99) > 0.25 && Math.hypot(20 + i * 5.8 - 64, 24 + r * 10 - 60) > 25) x.fillRect(20 + i * 5.8, 24 + r * 10, 4, 2 + 3 * rnd(i + r)); const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const flagM = flagTex.map((map) => new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.9 }));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.7, 12), std('#8A6A48')); pole.position.set(-1.15, 0.62, -0.75); pole.castShadow = true; flags.add(pole);
  const line = (A, B, n, sag, w) => { for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(w, w * 1.12, 6, 6).translate(0, -w * 0.56, 0), m = new THREE.Mesh(g, flagM[i % 5]), k = (i + 0.7) / (n + 0.5); m.position.lerpVectors(A, B, k); m.position.y -= Math.sin(k * Math.PI) * sag; m.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x); m.castShadow = true; m.userData = { b: g.attributes.position.array.slice(), h: w * 1.12 }; flags.add(m); F.push(m); }
    const lp = []; for (let i = 0; i <= 30; i++) { const k = i / 30, v = new THREE.Vector3().lerpVectors(A, B, k); v.y -= Math.sin(k * Math.PI) * sag; lp.push(v); } flags.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lp), 60, 0.005, 6), std('#EEE6D6'))); };
  const top = new THREE.Vector3(-1.15, 1.42, -0.75); line(top, new THREE.Vector3(2.1, 0.0, -1.5), 18, 0.22, 0.15); line(top, new THREE.Vector3(-2.9, -0.75, 0.6), 11, 0.16, 0.14); line(top, new THREE.Vector3(-1.9, -1.0, -3.0), 12, 0.18, 0.14);
  for (let i = 0; i < 34; i++) { const a = rnd(i) * 6.28, r = 0.05 + 0.3 * rnd(i + 60), m = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.15, 5, 5), flagM[i % 5]), P = m.geometry.attributes.position; for (let j = 0; j < P.count; j++) P.setZ(j, 0.03 * noise3(P.getX(j) * 16 + i, i, P.getY(j) * 16)); m.geometry.computeVertexNormals(); m.rotation.set(-1.35 + 0.7 * (rnd(i + 5) - 0.5), 0.7 * (rnd(i + 7) - 0.5), a); put(m, -1.12 + Math.cos(a) * r, -0.62 + Math.sin(a) * r, 0.03 + 0.09 * rnd(i + 9) * (1 - r)); }
  // old oxygen bottles, half buried
  const bottle = (c, x, z, ry, rz) => { const g = new THREE.Group(), b = std(c, { roughness: 0.38, clearcoat: 0.5 }), st = std('#B9BEC6', { metalness: 0.9, roughness: 0.3 }); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.34, 10, 28), b), band = new THREE.Mesh(new THREE.CylinderGeometry(0.0632, 0.0632, 0.05, 28), std('#F2F2EC')), neck = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.06, 16), st), valve = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.075, 12), st), knob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 16), std('#22262E')); band.position.y = 0.09; neck.position.y = 0.255; valve.rotation.z = Math.PI / 2; valve.position.y = 0.285; knob.position.y = 0.312; for (const m of [body, band, neck, valve, knob]) { m.castShadow = m.receiveShadow = true; g.add(m); } g.rotation.set(0, ry, rz); put(g, x, z, 0.03); };
  bottle('#E8791F', 0.98, -0.62, 0.5, 1.45); bottle('#D9A514', 1.14, -0.42, 0.9, 1.62); bottle('#E8791F', -1.62, 0.1, 2.2, 1.2);
  // fixed rope down the ridge on snow stakes
  const rp = []; for (let i = 0; i <= 40; i++) { const s = 0.9 + i * 0.17, x = s * 0.93 + 0.05, z = s * 0.52 - 0.1 + 0.03 * Math.sin(i); rp.push(new THREE.Vector3(x, surface(x, z) + 0.05 + 0.2 * Math.abs(Math.cos(i * Math.PI / 13)), z)); }
  const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 200, 0.0085, 8), std('#E7472F')); rope.castShadow = true; scene.add(rope);
  for (const i of [0, 13, 26, 39]) { const p = rp[i], m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.012), std('#C9CED6', { metalness: 0.85, roughness: 0.35 })); m.position.set(p.x, p.y - 0.12, p.z); m.rotation.z = -0.16; m.castShadow = true; scene.add(m); }
  // broken rocks poking through the snow
  const rockM = terrainMat({ scale: 1.3, snowLo: 0.72, snowHi: 0.94, relief: 1.2, big: 2.2 });
  for (let i = 0; i < 46; i++) { const a = rnd(i + 200) * 6.28, r = 1.25 + 4.6 * Math.pow(rnd(i + 300), 0.8), s = (0.05 + 0.22 * Math.pow(rnd(i + 400), 2.2)) * (0.6 + r * 0.2), x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < 2.6 && z > 0.3 && Math.abs(x) < 1.4) continue; const g = new THREE.IcosahedronGeometry(1, 5), P = g.attributes.position; for (let j = 0; j < P.count; j++) { const vx = P.getX(j), vy = P.getY(j), vz = P.getZ(j), k = 0.78 + 0.34 * ridged(vx * 0.8 + i, vy * 0.8 + vz * 0.6, 4) + 0.18 * noise3(vx * 2 + i, vy * 2, vz * 2); P.setXYZ(j, vx * k, vy * k * 0.7, vz * k); } g.computeVertexNormals(); const m = new THREE.Mesh(g, rockM); m.scale.setScalar(s); m.rotation.y = a * 3; put(m, x, z, s * 0.05); }
  // blowing snow: close flakes + long streaks hugging the ground
  const N = 520, pg = new THREE.BufferGeometry(), pa = new Float32Array(N * 3); pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.03, map: dot, transparent: true, opacity: 0.85, depthWrite: false })); pts.frustumCulled = false; scene.add(pts);
  const driftU = { uT: skyU.uT, uW: { value: 1 } }, driftG = shape(new THREE.PlaneGeometry(16, 13, 90, 90).rotateX(-Math.PI / 2), (x, z) => surface(x, z) + 0.05), drift = [0, 1, 2].map((k) => { const m = new THREE.Mesh(driftG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...driftU, uK: { value: k } }, vertexShader: 'varying vec2 q; uniform float uK; void main(){ q = position.xz; vec3 p = position; p.y += uK * 0.07; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
    fragmentShader: `varying vec2 q; uniform float uT, uW, uK; ${NOISE} void main(){ vec2 p = vec2(q.x * 0.55 - uT * (1.9 + uK * 0.5) * uW, q.y * 2.6 + uK * 7.0 + 0.5 * vn(q * 0.9)); float a = smoothstep(0.56, 0.9, fb(p)) * (0.26 - uK * 0.06); a *= smoothstep(8.0, 5.0, abs(q.x)) * smoothstep(6.5, 4.0, abs(q.y)); gl_FragColor = vec4(vec3(0.95,0.975,1.0), a); }` })); m.renderOrder = 2 + k; scene.add(m); return m; });
  return { scene, rig, flags, near, surface, update(t, wind = 1) { skyU.uT.value = t; driftU.uW.value = wind;
    for (let i = 0; i < N; i++) { const s = 2.2 + 2.6 * rnd(i + 9); pa[i * 3] = ((rnd(i) * 9 + t * s * wind) % 9) - 4.5; pa[i * 3 + 1] = -0.2 + rnd(i + 400) * 2.9 + 0.12 * Math.sin(t * 3 + i); pa[i * 3 + 2] = -3.2 + rnd(i + 800) * 6.2; } pg.attributes.position.needsUpdate = true;
    F.forEach((m, k) => { const P = m.geometry.attributes.position, b = m.userData.b; for (let i = 0; i < P.count; i++) { const h = -b[i * 3 + 1] / m.userData.h; P.setXYZ(i, b[i * 3] + h * 0.05, b[i * 3 + 1] + h * 0.03, 0.045 * h * Math.sin(t * 13 + k * 1.7 + b[i * 3] * 22 + h * 3)); } P.needsUpdate = true; m.geometry.computeVertexNormals(); });
  } };
}

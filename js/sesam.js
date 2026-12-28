import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// 3D-Tempel in de boog (model v5). Bron: artifact "Sesam open u v5", hier met de modelbestanden in de map model/.
const MAP = 'model/';
const boog = document.getElementById('boog'), canvas = document.getElementById('scene');
const statusEl = document.getElementById('status'), statusTekst = document.getElementById('statustekst'), spoor = document.getElementById('spoor');
const knop = document.getElementById('sesam'), knopTekst = document.getElementById('sesamtekst'), crowd = document.getElementById('crowd'), crowdTekst = document.getElementById('crowdtekst');
const toonCrowd = () => { crowd.classList.add('zichtbaar'); crowdTekst.classList.add('zichtbaar'); };
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Pas laden als de sectie in beeld komt (scheelt bezoekers die niet zo ver scrollen ruim 15 MB).
await new Promise(res => {
  if (!('IntersectionObserver' in window)) return res();
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); res(); } }, { rootMargin: '600px 0px' });
  io.observe(boog);
});

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 4000);

// ---- avondlucht
const zonRicht = new THREE.Vector3(1, 0.07, 0).normalize();
const luchtFn = `
  vec3 lucht(vec3 r){ float h = clamp(r.y, -0.2, 1.0);
    vec3 boven = vec3(0.30,0.27,0.45), horizon = vec3(0.88,0.62,0.55);
    vec3 c = mix(horizon, boven, smoothstep(0.0, 0.55, h));
    float z = max(dot(normalize(vec3(r.x,0.,r.z)), normalize(vec3(zon.x,0.,zon.z))), 0.);
    c += vec3(1.0,0.55,0.25) * pow(z, 6.0) * (1.0 - smoothstep(0.0, 0.35, h)) * 0.55; return c; }`;
const lucht = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { zon: { value: zonRicht } },
  vertexShader: 'varying vec3 r; void main(){ r = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec3 r; uniform vec3 zon;' + luchtFn + `
    void main(){ vec3 c = lucht(r); c = mix(c, vec3(0.30,0.22,0.27), smoothstep(0.0, -0.15, r.y)); gl_FragColor = vec4(c, 1.0); }` }));
lucht.renderOrder = -1; scene.add(lucht);
const HOR = new THREE.Color(0xe09e8c);
scene.fog = new THREE.Fog(HOR, 60, 400);

// ---- laden
const voortgang = (f, t) => { spoor.style.width = Math.round(f * 100) + '%'; if (t) statusTekst.textContent = t; };
const data = await (await fetch(MAP + 'web_data.json')).json();
const veilig = n => n.replace(/\s/g, '_').replace(/[\[\]\.:\/]/g, '');
if (data.zon) zonRicht.fromArray(data.zon).normalize();
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
let modelSuffix = '.gltf.json';
try { await MeshoptDecoder.ready; } catch (e) { modelSuffix = '.ruw.gltf.json'; }
// JSON met base64-buffer zelf omzetten naar een GLB in het geheugen (fetch van data:-adressen is hier niet toegestaan).
async function laadModel(bestand) {
  const j = await (await fetch(MAP + bestand)).json();
  const b = j.buffers && j.buffers[0];
  if (!b || !b.uri || !b.uri.startsWith('data:')) return loader.parseAsync(JSON.stringify(j), MAP);
  const bin = Uint8Array.from(atob(b.uri.slice(b.uri.indexOf(',') + 1)), c => c.charCodeAt(0));
  delete b.uri; b.byteLength = bin.length;
  const js = new TextEncoder().encode(JSON.stringify(j));
  const jl = (js.length + 3) & ~3, bl = (bin.length + 3) & ~3;
  const glb = new Uint8Array(12 + 8 + jl + 8 + bl), dv = new DataView(glb.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); glb.fill(0x20, 20, 20 + jl); glb.set(js, 20);
  dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004E4942, true); glb.set(bin, 28 + jl);
  return loader.parseAsync(glb.buffer, MAP);
}
const glasMat = new THREE.MeshPhysicalMaterial({ color: 0x1a2226, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
glasMat.onBeforeCompile = sh => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
    'vec3 vdG = normalize( vViewPosition ); vec3 nG = normalize( normal );\n' +
    'float fresG = 0.04 + 0.96 * pow( 1.0 - clamp( abs( dot( nG, vdG ) ), 0.0, 1.0 ), 5.0 );\n' +
    '#ifdef USE_ENVMAP\n vec3 envG = getIBLRadiance( vdG, nG, 0.03 );\n#else\n vec3 envG = vec3( 0.5 );\n#endif\n' +
    'outgoingLight = envG; diffuseColor.a = clamp( 0.06 + fresG * 1.3, 0.0, 0.7 );\n#include <opaque_fragment>');
};
const deuren = [], texLoader = new THREE.TextureLoader(), dichtTex = {}, lichtOpen = { value: 0 };
const GLANS = { vloer: 0.12, vloer1: 0.12, structuur: 0.12, gevels: 0.15, deuren: 0.15, daken: 0.08 };
const omgeving = (() => { const pm = new THREE.PMREMGenerator(renderer); const ls = new THREE.Scene(); ls.add(lucht.clone()); const t = pm.fromScene(ls, 0.02, 1, 4000).texture; pm.dispose(); return t; })();
const omgevingKubus = (() => { const rt = new THREE.WebGLCubeRenderTarget(32); const cc = new THREE.CubeCamera(1, 4000, rt); const ls = new THREE.Scene(); ls.add(lucht.clone()); cc.update(renderer, ls); return rt.texture; })();
function maakShader(m) {
  const t2 = m.userData.map2, gl = m.userData.glans || 0;
  if (!t2 && !gl) return;
  m.onBeforeCompile = sh => {
    let f = sh.fragmentShader, v = sh.vertexShader;
    if (t2) {
      sh.uniforms.map2 = { value: t2 }; sh.uniforms.lichtOpen = lichtOpen;
      f = 'uniform sampler2D map2; uniform float lichtOpen;\n' + f.replace('#include <map_fragment>',
        'vec4 kA = texture2D( map, vMapUv ); vec4 kB = texture2D( map2, vMapUv ); diffuseColor *= mix( kB, kA, lichtOpen );');
    }
    if (gl) {
      sh.uniforms.glans = { value: gl };
      v = 'varying float vFres;\n' + v.replace('#include <envmap_vertex>', '#include <envmap_vertex>\n#ifdef USE_ENVMAP\n vFres = pow( 1.0 - abs( dot( -cameraToVertex, worldNormal ) ), 5.0 );\n#endif');
      f = 'varying float vFres; uniform float glans;\n' + f.replace('#include <envmap_fragment>',
        '#ifdef USE_ENVMAP\n vec4 envC = textureCube( envMap, envMapRotation * vec3( flipEnvMap * vReflect.x, vReflect.yz ) );\n outgoingLight += envC.rgb * glans * ( 0.03 + 0.97 * vFres );\n#endif');
    }
    sh.fragmentShader = f; sh.vertexShader = v;
  };
  m.customProgramCacheKey = () => 'tos' + (t2 ? 'L' : '') + (gl ? 'G' + gl : '');
}
const bestanden = data.bestanden.filter(n => !n.startsWith('grond'));
const roots = [];
for (const [i, naam] of bestanden.entries()) {
  voortgang(i / bestanden.length, 'Tempel laden');
  const gltf = await laadModel(naam + modelSuffix);
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    if (naam === 'glas' || (o.material && o.material.name === 'WEB_GLAS')) { o.material = glasMat; o.renderOrder = 2; return; }
    const map = o.material.map; if (map) { map.anisotropy = renderer.capabilities.getMaxAnisotropy(); map.colorSpace = THREE.SRGBColorSpace; }
    o.material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
    const gl = GLANS[naam] || 0;
    if (gl > 0) { o.material.envMap = omgevingKubus; o.material.userData.glans = gl; }
    const dt = data.dicht_textures && data.dicht_textures[naam];
    if (dt && map) {
      if (!dichtTex[naam]) { const t = texLoader.load(MAP + dt); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = map.anisotropy; t.channel = map.channel; dichtTex[naam] = t; }
      o.material.userData.map2 = dichtTex[naam];
    }
    maakShader(o.material);
  });
  scene.add(gltf.scene); roots.push(gltf.scene);
  if (naam === 'deuren') gltf.scene.traverse(o => { if (o.isObject3D && o.name) deuren.push({ o }); });
}
glasMat.envMap = omgeving; glasMat.envMapIntensity = 1.4; glasMat.needsUpdate = true;

// ---- stil water: alleen de lucht spiegelt, met een zachte donkere zone rond het plateau
const box = new THREE.Box3(); for (const r of roots) box.expandByObject(r);
const C = box.getCenter(new THREE.Vector3()), minY = box.min.y;
{
  const g = new THREE.CircleGeometry(900, 96); g.rotateX(-Math.PI / 2);
  const vs = 'varying vec3 wp; void main(){ vec4 w = modelMatrix*vec4(position,1.); wp = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }';
  const basis = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthWrite: false, uniforms: { zon: { value: zonRicht }, mid: { value: new THREE.Vector2(C.x, C.z) }, tijd: { value: 0 } },
    vertexShader: vs,
    fragmentShader: 'varying vec3 wp; uniform vec3 zon; uniform vec2 mid; uniform float tijd;' + luchtFn + `
      void main(){ vec3 v = normalize(wp - cameraPosition);
        vec3 n = normalize(vec3(sin(wp.x*1.7+wp.z*0.6+tijd*0.6)*0.01 + sin(wp.z*3.1-tijd*0.4)*0.005, 1.0, cos(wp.z*1.3-wp.x*0.4+tijd*0.5)*0.01));
        vec3 r = reflect(v, n); r.y = abs(r.y);
        vec3 c = lucht(r) * 0.92;
        float rr = length(wp.xz - mid); c *= mix(0.72, 1.0, smoothstep(7.0, 11.0, rr));
        gl_FragColor = vec4(c, 1.0); }` }));
  basis.position.y = minY - 0.02; basis.renderOrder = -0.5; scene.add(basis);
  window.__water = basis.material.uniforms.tijd;
  const t = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { tint: { value: new THREE.Color(0x22121e).convertLinearToSRGB() }, hor: { value: HOR.clone().convertLinearToSRGB() } },
    vertexShader: vs,
    fragmentShader: `varying vec3 wp; uniform vec3 tint; uniform vec3 hor;
      void main(){ float d = length(wp.xz - cameraPosition.xz); float h = smoothstep(70.0, 450.0, d);
        gl_FragColor = vec4(mix(tint, hor * 0.95, h), mix(0.42, 0.85, h)); }` }));
  t.position.y = minY; t.renderOrder = 1; scene.add(t);
}

// ---- puien en ramen: de Blender-animatie afspelen (per onderdeel per frame de stand)
const anim = await (await fetch(MAP + 'deur_anim.json')).json();
const reeksen = {};
for (const [n, r] of Object.entries(anim.objecten)) { reeksen[veilig('W_' + n)] = r; reeksen[veilig('W_' + n + '_glas')] = r; }
const delen = deuren.filter(x => reeksen[x.o.name]).map(x => ({ o: x.o, r: reeksen[x.o.name] }));
const DUUR = (anim.frames[anim.frames.length - 1] - anim.frames[0]) / (anim.fps || 24);
const tA = new THREE.Vector3(), tB = new THREE.Vector3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion();
function zetDeuren(s) {
  lichtOpen.value = THREE.MathUtils.smootherstep(s, 0, 1);
  for (const x of delen) {
    const f = THREE.MathUtils.clamp(s, 0, 1) * (x.r.length - 1), i = Math.min(Math.floor(f), x.r.length - 2), k = f - i, A = x.r[i], B = x.r[i + 1];
    tA.set(A[0], A[1], A[2]); tB.set(B[0], B[1], B[2]); x.o.position.lerpVectors(tA, tB, k);
    qA.set(A[3], A[4], A[5], A[6]); qB.set(B[3], B[4], B[5], B[6]); x.o.quaternion.slerpQuaternions(qA, qB, k);
  }
}
let stand = 0, doel = 0, ooitOpen = false;
zetDeuren(0);
knop.addEventListener('click', () => {
  doel = doel ? 0 : 1;
  knop.setAttribute('aria-pressed', String(!!doel));
  knopTekst.textContent = doel ? 'Sesam sluit u' : 'Sesam open u';
  stil = 0;
});

// ---- camera: rond de Tempel draaien
const zonHoek = Math.atan2(zonRicht.z, zonRicht.x);
let hoek = zonHoek + 128 * Math.PI / 180, hoogte = 1.6, stil = 0;
let AFST = 33; const DOEL = new THREE.Vector3(C.x, minY + 3.6, C.z);
let sleep = null;
canvas.addEventListener('pointerdown', e => { sleep = { x: e.clientX, y: e.clientY, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); stil = 0; });
canvas.addEventListener('pointermove', e => {
  if (!sleep || e.pointerId !== sleep.id) return;
  hoek -= (e.clientX - sleep.x) * 0.006; hoogte = THREE.MathUtils.clamp(hoogte + (e.clientY - sleep.y) * 0.03, 0.6, 14);
  sleep.x = e.clientX; sleep.y = e.clientY; stil = 0;
});
const los = () => { sleep = null; };
canvas.addEventListener('pointerup', los); canvas.addEventListener('pointercancel', los);
canvas.addEventListener('keydown', e => {
  const k = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.8], ArrowDown: [0, -0.8] }[e.key];
  if (!k) return; e.preventDefault(); hoek += k[0]; hoogte = THREE.MathUtils.clamp(hoogte + k[1], 0.6, 14); stil = 0;
});

function grootte() {
  const w = boog.clientWidth, h = boog.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  const lens = camera.aspect >= 1 ? 35 : 50, hf = 2 * Math.atan(18 / lens);   // zoals Blender: sensor 36 mm op de langste zijde
  camera.fov = THREE.MathUtils.radToDeg(camera.aspect >= 1 ? 2 * Math.atan(Math.tan(hf / 2) / camera.aspect) : hf);
  camera.updateProjectionMatrix();
}
new ResizeObserver(grootte).observe(boog); grootte();

let zichtbaar = true;
new IntersectionObserver(es => { zichtbaar = es[0].isIntersecting; if (zichtbaar) requestAnimationFrame(stap); }).observe(boog);
const klok = new THREE.Clock(); let t = 0;
function stap() {
  const ruw = klok.getDelta(), dt = Math.min(ruw, 0.05), dtDeur = Math.min(ruw, 0.25); t += dt; stil += dt;
  if (Math.abs(stand - doel) > 1e-4) {
    stand = THREE.MathUtils.clamp(stand + Math.sign(doel - stand) * dtDeur / DUUR, 0, 1); zetDeuren(stand);
    if (stand >= 1 && !ooitOpen) { ooitOpen = true; toonCrowd(); }
  }
  if (!rustig && !sleep && stil > 4) hoek += dt * 0.035;   // langzaam rond als niemand iets doet
  if (!rustig) window.__water.value = t;
  camera.position.set(C.x + Math.cos(hoek) * AFST, minY + hoogte, C.z + Math.sin(hoek) * AFST);
  camera.lookAt(DOEL); lucht.position.copy(camera.position);
  renderer.render(scene, camera);
  if (zichtbaar) requestAnimationFrame(stap);
}
requestAnimationFrame(stap);
voortgang(1, 'Klaar');
boog.classList.add('levend'); statusEl.classList.add('weg');
knop.disabled = false;
window.__web = { klaar: true, info: () => [stand, doel, zichtbaar, delen.length, DUUR], deuren: s => { stand = doel = s; zetDeuren(s); if (s >= 1) { ooitOpen = true; toonCrowd(); } }, hoek: a => { hoek = zonHoek + a * Math.PI / 180; stil = 0; }, hoogte: h => { hoogte = h; }, afstand: d => { AFST = d; } };

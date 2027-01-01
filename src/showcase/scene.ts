import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** The home page's 3D toys, built from primitives: no model files to download. */
export interface ShowcaseScene {
  setSlide: (index: number) => void;
  setFinish: (hex: string) => void;
  dispose: () => void;
}

export function createShowcaseScene(host: HTMLElement, reducedMotion: boolean): ShowcaseScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  host.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.6;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.8, 14);
  const key = new THREE.DirectionalLight(0xfff2dd, 2.2);
  key.position.set(5, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  scene.add(key, new THREE.AmbientLight(0xffffff, 0.25));

  const owned = new Set<{ dispose: () => void }>([env, pmrem]);
  const canvasTexture = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    owned.add(t);
    return t;
  };
  /** Text printed on a flat face. */
  const print = (text: string, w: number, h: number, ink: string, paper: string, size = 0.62) =>
    canvasTexture(w, h, (c) => {
      c.fillStyle = paper;
      c.fillRect(0, 0, w, h);
      c.fillStyle = ink;
      c.font = `700 ${h * size}px Rubik, Georgia, serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, w / 2, h * 0.53, w * 0.92);
    });

  const gloss = (color: string, roughness = 0.28) => {
    const m = new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 });
    owned.add(m);
    return m;
  };
  const metal = (color: string, roughness = 0.18) => {
    const m = new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness });
    owned.add(m);
    return m;
  };
  const flat = (map: THREE.Texture) => {
    const m = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    owned.add(m);
    return m;
  };
  const paint = gloss('#b51f18');
  const chrome = metal('#e9edf2');
  const gold = metal('#f4b63c', 0.22);
  const dark = gloss('#151b33', 0.45);
  const cream = gloss('#fff4dc', 0.4);

  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    owned.add(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 4, r);
  const plate = (parent: THREE.Object3D, w: number, h: number, map: THREE.Texture, x: number, y: number, z: number) =>
    mesh(new THREE.PlaneGeometry(w, h), flat(map), parent, x, y, z);

  // every slide has its own toy; only the one on stage is shown
  const world = new THREE.Group();
  scene.add(world);
  const toys = Array.from({ length: 4 }, () => {
    const g = new THREE.Group();
    g.scale.setScalar(0.001);
    g.visible = false;
    world.add(g);
    return g;
  });

  /* ---------- calculator ---------- */
  const [calc, books, mic, watch] = toys;
  mesh(box(3, 4.3, 0.7, 0.34), paint, calc);
  mesh(box(2.5, 0.95, 0.16, 0.08), chrome, calc, 0, 1.4, 0.34);
  plate(calc, 2.3, 0.78, print('x² − 5x + 6 = 0', 640, 216, '#151b33', '#dcefd8', 0.4), 0, 1.4, 0.43);
  ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', 'π', '√', '='].forEach((label, i) => {
    const x = -1.02 + (i % 4) * 0.68, y = 0.45 - Math.floor(i / 4) * 0.68;
    const accent = label === '=';
    mesh(box(0.54, 0.52, 0.28, 0.13), accent ? gold : i % 4 === 3 ? dark : cream, calc, x, y, 0.34);
    plate(calc, 0.34, 0.34, print(label, 96, 96, accent ? '#151b33' : i % 4 === 3 ? '#ffc23d' : '#151b33', accent ? '#f4b63c' : i % 4 === 3 ? '#151b33' : '#fff4dc', 0.8), x, y, 0.485);
  });

  /* ---------- one book per topic ---------- */
  [['Integral', '#4a3fc4'], ['Logarifm', '#d8382f'], ['Trigonometriya', '#ee7b3a'], ['Geometriya', '#f4b63c'], ['Algebra', '#2fae9b']]
    .reverse()
    .forEach(([name, color], i) => {
      const book = new THREE.Group();
      book.position.set(Math.sin(i * 2.3) * 0.22, -1.5 + i * 0.75, 0);
      book.rotation.y = Math.sin(i * 1.9) * 0.22;
      mesh(box(3.6, 0.62, 2, 0.1), gloss(color), book);
      mesh(box(3.5, 0.44, 1.9, 0.04), cream, book, 0.1, 0, 0.07);
      plate(book, 2.2, 0.46, print(name, 512, 108, '#ffffff', color), -0.35, 0, 1.03);
      books.add(book);
    });

  /* ---------- studio microphone ---------- */
  mesh(new THREE.CapsuleGeometry(0.9, 1.1, 12, 40), chrome, mic, 0, 0.75, 0);
  for (let i = -3; i <= 3; i++) mesh(new THREE.TorusGeometry(0.915, 0.025, 10, 64), dark, mic, 0, 0.75 + i * 0.22, 0).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.96, 0.09, 16, 72), gold, mic, 0, 0.75, 0).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(1.25, 0.13, 16, 64, Math.PI), paint, mic, 0, 0.35, 0).rotation.z = Math.PI;
  mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 24), chrome, mic, 0, -1.3, 0);
  mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.35, 48), paint, mic, 0, -1.85, 0);
  const waves = [1.9, 2.4, 2.9].map((r) => mesh(new THREE.TorusGeometry(r, 0.03, 8, 96), cream, mic, 0, 0.6, -0.5));

  /* ---------- stopwatch ---------- */
  const face = canvasTexture(512, 512, (c) => {
    c.fillStyle = '#fff6e2';
    c.fillRect(0, 0, 512, 512);
    c.translate(256, 256);
    c.strokeStyle = c.fillStyle = '#151b33';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (let i = 0; i < 60; i++) {
      c.rotate(Math.PI / 30);
      c.lineWidth = i % 5 === 4 ? 8 : 3;
      c.beginPath();
      c.moveTo(0, -232);
      c.lineTo(0, i % 5 === 4 ? -200 : -214);
      c.stroke();
    }
    c.font = '800 96px Rubik, Georgia, serif';
    c.fillText('180', 0, 78);
    c.font = '700 30px Rubik, Georgia, serif';
    c.fillText('DAQIQA', 0, 142);
  });
  mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.6, 64), paint, watch).rotation.x = Math.PI / 2;
  mesh(new THREE.CircleGeometry(1.65, 64), flat(face), watch, 0, 0, 0.31);
  mesh(new THREE.TorusGeometry(1.74, 0.16, 20, 96), chrome, watch, 0, 0, 0.3);
  mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 24), chrome, watch, 0, 2.15, 0);
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.22, 32), gold, watch, 0, 2.5, 0);
  const hand = new THREE.Group();
  hand.position.z = 0.36;
  watch.add(hand);
  mesh(box(0.07, 1.35, 0.04, 0.02), paint, hand, 0, 0.5, 0);
  mesh(new THREE.SphereGeometry(0.13, 24, 24), gold, hand);

  /* ---------- loose symbol cubes ---------- */
  const colours = ['#d8382f', '#14b8a6', '#f4b63c', '#4a3fc4', '#fff4dc'];
  const cubes = ['π', '√', '∫', 'x', 'y', '+', '=', '7', '∑', '%', '3', '÷', '∞', 'Δ', '2', 'α', 'n', '5', 'θ', '−'].map((symbol, i) => {
    const color = colours[i % colours.length];
    const size = 0.34 + ((i * 7) % 5) * 0.035;
    const cube = new THREE.Group();
    mesh(box(size, size, size, size * 0.18), gloss(color), cube);
    const ink = i % 5 === 2 || i % 5 === 4 ? '#151b33' : '#ffffff';
    plate(cube, size * 0.7, size * 0.7, print(symbol, 96, 96, ink, color, 0.85), 0, 0, size / 2 + 0.004);
    world.add(cube);
    // scattered around the stage by the golden angle, never over the middle
    const a = i * 2.39996;
    const home = new THREE.Vector3(Math.cos(a) * (3.6 + (i % 4) * 1.15), Math.sin(a) * (2.2 + (i % 3) * 0.7), -2.5 + (i % 6) * 0.75);
    // keep the lower left clear: the slide's words are there
    if (home.x < 0 && home.y < 1.7) home.y = 2 - home.y * 0.55;
    cube.traverse((o) => (o.castShadow = false));
    return { cube, home, phase: i };
  });

  const floor = mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.18 }), scene, 0, -2.7, 0);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  owned.add(floor.material as THREE.Material);

  // which toy each slide shows, and how it is turned
  const STAGE = [
    { toy: 0, turn: -0.42 }, { toy: 1, turn: -0.35 }, { toy: 2, turn: -0.25 }, { toy: 3, turn: -0.35 }, { toy: 0, turn: 0.35 },
  ];
  let slide = 0, time = 0, wide = true;
  const pointer = { x: 0, y: 0 };

  const draw = (dt: number) => {
    const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 6);
    const { toy, turn } = STAGE[slide];
    toys.forEach((g, i) => {
      const on = i === toy;
      const s = THREE.MathUtils.lerp(g.scale.x, on ? (wide ? 1 : 0.72) : 0.001, ease);
      g.scale.setScalar(s);
      g.visible = s > 0.02;
      // wide screens: toy on the right, words on the left; phones: toy on top
      g.position.set(wide ? 2.4 : 0, (wide ? -0.15 : 1.15) + Math.sin(time * 0.9) * 0.07, 0);
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, (on ? turn : turn + 3) + pointer.x * 0.25, ease);
      g.rotation.x = pointer.y * 0.08;
    });
    waves.forEach((w, i) => w.scale.setScalar(1 + Math.sin(time * 2.4 - i) * 0.05));
    hand.rotation.z = -time * 0.7;
    cubes.forEach(({ cube, home, phase }) => {
      cube.position.set(home.x - pointer.x * home.z * 0.12, home.y + Math.sin(time * 0.6 + phase) * 0.16, home.z);
      cube.rotation.set(Math.sin(time * 0.4 + phase) * 0.5, Math.sin(time * 0.3 + phase * 2) * 0.7 + slide * 0.6, Math.sin(phase) * 0.25);
    });
    renderer.render(scene, camera);
  };

  let frame = 0, last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(now - last, 50) / 1000;
    last = now;
    time += dt;
    draw(dt);
    frame = requestAnimationFrame(loop);
  };
  const onMove = (e: PointerEvent) => {
    if (reducedMotion) return;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onMove);
  const resize = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    wide = w / h > 1.05;
    camera.fov = wide ? 30 : 42;
    camera.updateProjectionMatrix();
    draw(1);
  });
  resize.observe(host);
  if (!reducedMotion) frame = requestAnimationFrame(loop);

  return {
    setSlide: (i) => { slide = i; if (reducedMotion) draw(1); },
    setFinish: (hex) => { paint.color.set(hex); if (reducedMotion) draw(1); },
    dispose: () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('pointermove', onMove);
      owned.forEach((x) => x.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

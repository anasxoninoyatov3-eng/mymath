import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * A small glossy still life of solids: frosted glass, polished metal and coordinate rings under
 * studio light. It follows the pointer a little and rests when off screen or motion is reduced.
 */
export default function Hero3DCanvas() {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0xffffff, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const studio = new RoomEnvironment();
    const env = pmrem.fromScene(studio, 0.04);
    scene.environment = env.texture;
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(3, 5, 4);
    scene.add(key);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    const world = new THREE.Group();
    scene.add(world);

    const owned: { dispose: () => void }[] = [env, pmrem, studio];
    const own = <T extends { dispose: () => void }>(x: T) => (owned.push(x), x);

    const glass = own(new THREE.MeshPhysicalMaterial({
      color: 0x93b4ff, roughness: 0.22, metalness: 0, transmission: 0.72, thickness: 1.4, ior: 1.4,
      clearcoat: 1, clearcoatRoughness: 0.12, flatShading: true,
    }));
    const metal = (color: number, roughness = 0.18) => own(new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness }));
    const gloss = (color: number) => own(new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }));

    interface Floater { mesh: THREE.Object3D; y: number; phase: number; spin: number }
    const floaters: Floater[] = [];
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material, [x, y, z]: number[], spin: number) => {
      const mesh = new THREE.Mesh(own(geometry), material);
      mesh.position.set(x, y, z);
      mesh.rotation.set(x, y, z);
      world.add(mesh);
      floaters.push({ mesh, y, phase: floaters.length * 1.7, spin });
      return mesh;
    };

    const core = add(new THREE.IcosahedronGeometry(1.05, 0), glass, [0, 0.1, 0], 0.18);
    const edges = new THREE.LineSegments(
      own(new THREE.EdgesGeometry(core.geometry)),
      own(new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })),
    );
    core.add(edges);
    add(new THREE.TorusKnotGeometry(0.34, 0.12, 160, 24), metal(0x2563eb), [1.75, 0.85, -0.2], 0.4);
    add(new THREE.OctahedronGeometry(0.42), gloss(0x10b981), [-1.75, -0.35, 0.4], -0.5);
    add(new THREE.SphereGeometry(0.28, 48, 32), gloss(0xf97316), [1.5, -0.95, 0.8], 0);
    add(new THREE.ConeGeometry(0.32, 0.6, 48), metal(0xe2e8f0, 0.28), [-1.5, 1.05, -0.4], 0.35);
    add(new THREE.SphereGeometry(0.11, 32, 16), metal(0x2563eb), [-0.75, -1.3, 0.9], 0);

    const rings = [
      { radius: 1.75, color: 0x93c5fd, tilt: [1.35, 0.25, 0] },
      { radius: 2.05, color: 0x6ee7b7, tilt: [1.75, -0.45, 0] },
    ].map(({ radius, color, tilt }) => {
      const ring = new THREE.Mesh(own(new THREE.TorusGeometry(radius, 0.012, 12, 160)), metal(color, 0.3));
      ring.rotation.set(tilt[0], tilt[1], tilt[2]);
      const bead = new THREE.Mesh(own(new THREE.SphereGeometry(0.07, 24, 16)), gloss(0x2563eb));
      ring.add(bead);
      world.add(ring);
      return { bead, radius };
    });

    // soft contact shadow: a blurred disc painted once
    const paint = document.createElement('canvas');
    paint.width = paint.height = 256;
    const g = paint.getContext('2d')!;
    const fade = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    fade.addColorStop(0, 'rgba(15,23,42,0.28)');
    fade.addColorStop(1, 'rgba(15,23,42,0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 256, 256);
    const shadow = new THREE.Mesh(
      own(new THREE.PlaneGeometry(4.2, 2.2)),
      own(new THREE.MeshBasicMaterial({ map: own(new THREE.CanvasTexture(paint)), transparent: true, depthWrite: false })),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.75;
    scene.add(shadow);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = { x: 0, y: 0 }, eased = { x: 0, y: 0 };
    let time = 0;
    const draw = () => {
      eased.x += (pointer.x - eased.x) * 0.05;
      eased.y += (pointer.y - eased.y) * 0.05;
      floaters.forEach(({ mesh, y, phase, spin }) => {
        mesh.position.y = y + Math.sin(time * 0.9 + phase) * 0.09;
        mesh.rotation.y = phase + time * spin;
        mesh.rotation.x = phase * 0.4 + time * spin * 0.5;
      });
      rings.forEach(({ bead, radius }, i) => {
        const a = time * (0.45 - i * 0.7) + i * 2;
        bead.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      });
      world.rotation.set(eased.y * 0.16, eased.x * 0.34, 0);
      camera.position.set(eased.x * 0.5, 0.7 - eased.y * 0.35, 8.2);
      camera.lookAt(0, -0.15, 0);
      renderer.render(scene, camera);
    };

    let frame = 0, last = performance.now(), visible = true;
    const loop = (now: number) => {
      time += Math.min(now - last, 50) / 1000;
      last = now;
      draw();
      frame = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      last = performance.now();
      if (reduced.matches) draw();
      else if (visible) frame = requestAnimationFrame(loop);
    };
    const onMove = (e: PointerEvent) => {
      if (reduced.matches) return;
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove);

    const resize = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // widen the lens on narrow screens so nothing is cut off
      camera.fov = w / h < 1.15 ? 32 * (1.15 / (w / h)) : 32;
      camera.updateProjectionMatrix();
      draw();
    });
    resize.observe(el);
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; play(); });
    seen.observe(el);
    reduced.addEventListener('change', play);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      reduced.removeEventListener('change', play);
      window.removeEventListener('pointermove', onMove);
      owned.forEach((x) => x.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div ref={host} className="h-full w-full [&>canvas]:!h-full [&>canvas]:!w-full" role="img" aria-label="Uch o'lchamli matematik shakllar: ikosaedr, tugun, oktaedr va koordinata halqalari">
      {failed && <p className="label p-6">Brauzeringizda WebGL o'chirilgan.</p>}
    </div>
  );
}

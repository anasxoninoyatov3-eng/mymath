import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface SculptureParams {
  frequency: number;
  amplitude: number;
  curvature: number;
  morph: number; // 0 = hyperbolic paraboloid, 1 = trigonometric wave
}

const N = 44; // grid cells per side
const AMBER = new THREE.Color('#f59e0b');
const CYAN = new THREE.Color('#06b6d4');

export default function Hero3DCanvas({ params }: { params: SculptureParams }) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef(params);
  live.current = params;
  const redraw = useRef<() => void>(() => {});
  const [failed, setFailed] = useState(false);

  useEffect(() => redraw.current(), [params]);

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
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    const world = new THREE.Group();
    scene.add(world);

    // surface: one vertex buffer shared by the wire grid and the points
    const positions = new Float32Array((N + 1) * (N + 1) * 3);
    const colors = new Float32Array(positions.length);
    const index: number[] = [];
    const id = (i: number, j: number) => i * (N + 1) + j;
    for (let i = 0; i <= N; i++) {
      for (let j = 0; j <= N; j++) {
        if (i < N && j % 2 === 0) index.push(id(i, j), id(i + 1, j));
        if (j < N && i % 2 === 0) index.push(id(i, j), id(i, j + 1));
      }
    }
    const surface = new THREE.BufferGeometry();
    surface.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    surface.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    surface.setIndex(index);
    const lineMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75 });
    const pointMat = new THREE.PointsMaterial({ vertexColors: true, size: 0.022 });
    const lines = new THREE.LineSegments(surface, lineMat);
    const dots = new THREE.Points(surface, pointMat);
    lines.frustumCulled = dots.frustumCulled = false;
    world.add(lines, dots);

    const solids = [
      new THREE.IcosahedronGeometry(0.34), new THREE.OctahedronGeometry(0.34),
      new THREE.DodecahedronGeometry(0.28), new THREE.TetrahedronGeometry(0.34),
    ].map((geometry, i) => {
      const edges = new THREE.EdgesGeometry(geometry);
      geometry.dispose();
      const mesh = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: i % 2 ? CYAN : AMBER }));
      world.add(mesh);
      return mesh;
    });

    const axes: THREE.ArrowHelper[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(([x, y, z]) => {
      const dir = new THREE.Vector3(x, y, z);
      const arrow = new THREE.ArrowHelper(dir, dir.clone().multiplyScalar(-2.1), 4.3, 0x6b7484, 0.14, 0.07);
      world.add(arrow);
      return arrow;
    });

    const color = new THREE.Color();
    let time = 0;
    const update = () => {
      const { frequency, amplitude, curvature, morph } = live.current;
      for (let i = 0; i <= N; i++) {
        for (let j = 0; j <= N; j++) {
          const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1;
          const saddle = curvature * (u * u - v * v) + amplitude * 0.18 * Math.sin(frequency * (u + v) + time);
          const wave = amplitude * Math.sin(frequency * Math.PI * 0.5 * u + time) * Math.cos(frequency * Math.PI * 0.5 * v + time * 0.6);
          const y = saddle * (1 - morph) + wave * morph;
          const k = id(i, j) * 3;
          positions[k] = u * 1.6;
          positions[k + 1] = y * 0.9;
          positions[k + 2] = v * 1.6;
          color.copy(CYAN).lerp(AMBER, THREE.MathUtils.clamp(y + 0.5, 0, 1));
          color.toArray(colors, k);
        }
      }
      surface.attributes.position.needsUpdate = true;
      surface.attributes.color.needsUpdate = true;
      solids.forEach((s, i) => {
        const a = time * 0.35 + (i * Math.PI) / 2;
        s.position.set(Math.cos(a) * 2.15, Math.sin(time * 0.8 + i * 2) * 0.35 + 0.55, Math.sin(a) * 2.15);
        s.rotation.set(time * 0.5 + i, time * 0.7, 0);
        s.scale.setScalar(1 - morph * 0.35);
      });
    };

    const pointer = { x: 0, y: 0, spin: 0, dragX: null as number | null };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (pointer.dragX !== null) {
        pointer.spin += (e.clientX - pointer.dragX) * 0.008;
        pointer.dragX = e.clientX;
      }
      if (reduced.matches) draw();
    };
    const onDown = (e: PointerEvent) => { pointer.dragX = e.clientX; };
    const onUp = () => { pointer.dragX = null; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('pointerdown', onDown);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const draw = () => {
      update();
      world.rotation.y = 0.65 + pointer.spin + pointer.x * 0.35 + time * 0.06;
      camera.position.set(0, 2.5 - pointer.y * 0.9, 6.1);
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    redraw.current = () => { if (reduced.matches) draw(); };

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

    const resize = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // widen the lens on narrow screens so the sculpture stays in frame
      camera.fov = w / h < 1 ? 52 : 38;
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
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointerdown', onDown);
      surface.dispose();
      lineMat.dispose();
      pointMat.dispose();
      solids.forEach((s) => { s.geometry.dispose(); (s.material as THREE.Material).dispose(); });
      axes.forEach((a) => a.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div ref={host} className="h-full w-full cursor-grab touch-pan-y [&>canvas]:!h-full [&>canvas]:!w-full" role="img" aria-label="Uch o'lchamli matematik haykal: giperbolik paraboloid va to'lqin sirti">
      {failed && <p className="label p-6">Brauzeringizda WebGL o'chirilgan.</p>}
    </div>
  );
}

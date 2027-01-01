import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, Crosshair, PenLine, Eraser, Move } from 'lucide-react';
import { compile } from '@/lib/expr';
import type { GraphSpec } from '@/data/practiceProblems';

// the data names colours by role: main curve, highlight, extra
const COLORS = { amber: '#2563eb', cyan: '#f97316', ivory: '#10b981' };
type View = GraphSpec['view'];

const niceStep = (span: number) => {
  const raw = span / 8;
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map((k) => k * p).find((s) => s >= raw)!;
};

interface Props { graph: GraphSpec; resetKey?: string; height?: number }

/** Graphing board: pan, zoom, draggable polygon vertices and freehand pencil. */
export function FunctionPlot({ graph, resetKey = '', height = 420 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [view, setView] = useState<View>(graph.view);
  const [polygon, setPolygon] = useState(graph.polygon);
  const [pencil, setPencil] = useState(false);
  const [strokes, setStrokes] = useState<[number, number][][]>([]);
  const [cursor, setCursor] = useState<[number, number] | null>(null);
  const drag = useRef<{ mode: 'pan' | 'vertex' | 'draw'; index: number; x: number; y: number } | null>(null);

  const reset = () => { setView(graph.view); setPolygon(graph.polygon); setStrokes([]); };
  useEffect(reset, [resetKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(240, e.contentRect.width)));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  // equal units on both axes so that circles and angles are true to shape
  const [xMin, xMax, yMin, yMax] = view;
  const unit = Math.min(width / (xMax - xMin), height / (yMax - yMin));
  const cx = (xMin + xMax) / 2, cy = (yMin + yMax) / 2;
  const sx = (x: number) => width / 2 + (x - cx) * unit;
  const sy = (y: number) => height / 2 - (y - cy) * unit;
  const wx = (px: number) => cx + (px - width / 2) / unit;
  const wy = (py: number) => cy - (py - height / 2) / unit;
  const left = wx(0), right = wx(width), bottom = wy(height), top = wy(0);

  const step = niceStep(right - left);
  const ticks = (a: number, b: number) => {
    const out: number[] = [];
    for (let v = Math.ceil(a / step) * step; v <= b; v += step) out.push(Number(v.toFixed(10)));
    return out;
  };

  const curves = useMemo(
    () => (graph.functions ?? []).map((fn) => {
      try { return { ...fn, f: compile(fn.expr) }; } catch { return null; }
    }).filter((c) => c !== null),
    [graph.functions],
  );

  const path = (f: ReturnType<typeof compile>) => {
    let d = '', pen = false, prev = 0;
    for (let px = 0; px <= width; px += 1.5) {
      const py = sy(f({ x: wx(px) }));
      const ok = Number.isFinite(py) && py > -height * 4 && py < height * 5;
      if (ok && pen && Math.abs(py - prev) < height) d += `L${px},${py.toFixed(1)}`;
      else if (ok) d += `M${px},${py.toFixed(1)}`;
      pen = ok;
      prev = py;
    }
    return d;
  };

  const shadePath = () => {
    if (!graph.shade) return '';
    const { expr, from, to } = graph.shade;
    const f = compile(expr);
    let d = `M${sx(from)},${sy(0)}`;
    for (let i = 0; i <= 80; i++) {
      const x = from + ((to - from) * i) / 80;
      d += `L${sx(x)},${sy(f({ x }))}`;
    }
    return d + `L${sx(to)},${sy(0)}Z`;
  };

  const zoom = (k: number) => setView([cx - (cx - xMin) * k, cx + (xMax - cx) * k, cy - (cy - yMin) * k, cy + (yMax - cy) * k]);

  const local = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  const onDown = (e: React.PointerEvent) => {
    const [px, py] = local(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    const vertex = polygon?.findIndex(([x, y]) => Math.hypot(sx(x) - px, sy(y) - py) < 14) ?? -1;
    if (pencil) {
      setStrokes((s) => [...s, [[wx(px), wy(py)]]]);
      drag.current = { mode: 'draw', index: 0, x: px, y: py };
    } else if (vertex >= 0) drag.current = { mode: 'vertex', index: vertex, x: px, y: py };
    else drag.current = { mode: 'pan', index: 0, x: px, y: py };
  };

  const onMove = (e: React.PointerEvent) => {
    const [px, py] = local(e);
    setCursor([wx(px), wy(py)]);
    const d = drag.current;
    if (!d) return;
    if (d.mode === 'draw') setStrokes((s) => [...s.slice(0, -1), [...s[s.length - 1], [wx(px), wy(py)]]]);
    else if (d.mode === 'vertex') {
      const snap = (v: number) => Math.round(v * 2) / 2;
      setPolygon((p) => p!.map((v, i) => (i === d.index ? [snap(wx(px)), snap(wy(py))] : v)));
    } else {
      const dx = (px - d.x) / unit, dy = (py - d.y) / unit;
      setView(([a, b, c, q]) => [a - dx, b - dx, c + dy, q + dy]);
      drag.current = { ...d, x: px, y: py };
    }
  };

  const measures = polygon && (() => {
    const sides = polygon.map(([x, y], i) => {
      const [x2, y2] = polygon[(i + 1) % polygon.length];
      return { len: Math.hypot(x2 - x, y2 - y), mx: (x + x2) / 2, my: (y + y2) / 2 };
    });
    const area = Math.abs(polygon.reduce((s, [x, y], i) => {
      const [x2, y2] = polygon[(i + 1) % polygon.length];
      return s + x * y2 - x2 * y;
    }, 0)) / 2;
    return { sides, area, perimeter: sides.reduce((s, v) => s + v.len, 0) };
  })();

  return (
    <div ref={box} className="relative select-none">
      <svg
        width={width} height={height}
        className={`block touch-none bg-surface ${pencil ? 'cursor-crosshair' : 'cursor-grab'}`}
        role="img" aria-label="Interaktiv koordinata tekisligi"
        onPointerDown={onDown} onPointerMove={onMove}
        onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}
        onPointerLeave={() => setCursor(null)}
        onWheel={(e) => zoom(e.deltaY > 0 ? 1.08 : 0.92)}
      >
        <g stroke="#eef2f7">
          {ticks(left, right).map((v) => <line key={v} x1={sx(v)} x2={sx(v)} y1={0} y2={height} />)}
          {ticks(bottom, top).map((v) => <line key={v} y1={sy(v)} y2={sy(v)} x1={0} x2={width} />)}
        </g>
        <g stroke="#94a3b8">
          <line x1={0} x2={width} y1={sy(0)} y2={sy(0)} />
          <line y1={0} y2={height} x1={sx(0)} x2={sx(0)} />
        </g>
        <g fill="#64748b" fontSize="10" fontFamily="JetBrains Mono, monospace">
          {ticks(left, right).filter((v) => v !== 0).map((v) => <text key={v} x={sx(v) + 3} y={sy(0) + 12}>{v}</text>)}
          {ticks(bottom, top).filter((v) => v !== 0).map((v) => <text key={v} x={sx(0) + 5} y={sy(v) - 3}>{v}</text>)}
        </g>

        {graph.shade && <path d={shadePath()} fill="#10b981" fillOpacity={0.18} stroke="#10b981" />}
        {curves.map((c) => <path key={c.expr} d={path(c.f)} fill="none" stroke={COLORS[c.color ?? 'amber']} strokeWidth={2} />)}

        {polygon && measures && (
          <g>
            <polygon points={polygon.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')} fill="#2563eb12" stroke="#2563eb" strokeWidth={2} />
            {measures.sides.map((s, i) => (
              <text key={i} x={sx(s.mx)} y={sy(s.my)} fill="#0f172a" fontSize="12" fontFamily="JetBrains Mono, monospace" textAnchor="middle" stroke="#ffffff" strokeWidth="4" paintOrder="stroke">
                {Number(s.len.toFixed(2))}
              </text>
            ))}
            {polygon.map(([x, y], i) => <circle key={i} cx={sx(x)} cy={sy(y)} r={6} fill="#ffffff" stroke="#f97316" strokeWidth={2} />)}
          </g>
        )}

        {graph.points?.map((p) => (
          <g key={`${p.x},${p.y}`}>
            <circle cx={sx(p.x)} cy={sy(p.y)} r={4.5} fill="#f97316" />
            <text x={sx(p.x) + 7} y={sy(p.y) - 7} fill="#f97316" fontSize="12" fontFamily="JetBrains Mono, monospace">{p.label}</text>
          </g>
        ))}

        {strokes.map((s, i) => (
          <polyline key={i} points={s.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')} fill="none" stroke="#0f172a" strokeWidth={1.8} strokeLinecap="round" />
        ))}
      </svg>

      <div className="absolute right-2 top-2 flex gap-1">
        <button className="btn !p-2" onClick={() => zoom(0.8)} aria-label="Yaqinlashtirish"><Plus size={14} /></button>
        <button className="btn !p-2" onClick={() => zoom(1.25)} aria-label="Uzoqlashtirish"><Minus size={14} /></button>
        <button className="btn !p-2" onClick={reset} aria-label="Boshlang'ich holat"><Crosshair size={14} /></button>
        <button className={`btn !p-2 ${pencil ? 'btn-primary' : ''}`} onClick={() => setPencil((v) => !v)} aria-label="Qalam rejimi" aria-pressed={pencil}>
          {pencil ? <PenLine size={14} /> : <Move size={14} />}
        </button>
        {strokes.length > 0 && <button className="btn !p-2" onClick={() => setStrokes([])} aria-label="Chizmani o'chirish"><Eraser size={14} /></button>}
      </div>

      <div className="pointer-events-none absolute bottom-2 left-2 flex flex-col gap-1 font-mono text-[11px] text-muted">
        {measures && <span className="text-fg">S = {Number(measures.area.toFixed(2))} &nbsp; P = {Number(measures.perimeter.toFixed(2))}</span>}
        {curves.filter((c) => c.label).map((c) => <span key={c.expr} style={{ color: COLORS[c.color ?? 'amber'] }}>{c.label}</span>)}
        {cursor && <span>x {cursor[0].toFixed(2)} &nbsp; y {cursor[1].toFixed(2)}</span>}
      </div>
    </div>
  );
}

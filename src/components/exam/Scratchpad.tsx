import { useEffect, useRef, useState } from 'react';
import { X, PenLine, Eraser, Trash2 } from 'lucide-react';
import { useExamStore } from '@/store/examStore';

const W = 1200, H = 720;

export function Scratchpad({ onClose }: { onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<[number, number] | null>(null);
  const [erase, setErase] = useState(false);

  useEffect(() => {
    const saved = useExamStore.getState().scratch;
    if (!saved) return;
    const img = new Image();
    img.onload = () => canvas.current?.getContext('2d')?.drawImage(img, 0, 0);
    img.src = saved;
  }, []);

  const at = (e: React.PointerEvent): [number, number] => {
    const r = canvas.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };
  const draw = (e: React.PointerEvent) => {
    if (!last.current) return;
    const ctx = canvas.current!.getContext('2d')!;
    const next = at(e);
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = '#151b33';
    ctx.lineWidth = erase ? 36 : 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(...last.current);
    ctx.lineTo(...next);
    ctx.stroke();
    last.current = next;
  };
  const save = () => {
    if (!last.current) return;
    last.current = null;
    useExamStore.getState().setScratch(canvas.current!.toDataURL());
  };

  return (
    <div className="fixed inset-0 z-[55] grid place-items-center bg-fg/40 backdrop-blur-sm p-3" role="dialog" aria-modal="true" aria-label="Qoralama">
      <div className="card w-full max-w-5xl p-3">
        <div className="mb-2 flex items-center gap-2">
          <span className="label mr-auto">Qoralama</span>
          <button className={`btn !p-2 ${!erase ? 'btn-primary' : ''}`} onClick={() => setErase(false)} aria-label="Qalam"><PenLine size={15} /></button>
          <button className={`btn !p-2 ${erase ? 'btn-primary' : ''}`} onClick={() => setErase(true)} aria-label="O'chirg'ich"><Eraser size={15} /></button>
          <button className="btn !p-2" onClick={() => { canvas.current!.getContext('2d')!.clearRect(0, 0, W, H); useExamStore.getState().setScratch(''); }} aria-label="Tozalash"><Trash2 size={15} /></button>
          <button className="btn !p-2" onClick={onClose} aria-label="Yopish"><X size={15} /></button>
        </div>
        <canvas ref={canvas} width={W} height={H} className="w-full touch-none rounded-xl border border-line bg-surface"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = at(e); draw(e); }}
          onPointerMove={draw} onPointerUp={save} onPointerCancel={save} />
      </div>
    </div>
  );
}

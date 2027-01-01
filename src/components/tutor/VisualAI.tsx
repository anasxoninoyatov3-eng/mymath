import { useState } from 'react';
import { LineChart, Trash2, Loader2 } from 'lucide-react';
import { compile } from '@/lib/expr';
import { askTutor } from '@/lib/tutorApi';
import type { TutorContext } from './TutorHub';

export function VisualAI({ problem, plot, clearPlots, plotted }: TutorContext) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const add = (raw: string): boolean => {
    const expr = raw.replace(/^\s*(y|f\(x\))\s*=/i, '').trim();
    try {
      const f = compile(expr);
      if (![-2.3, 0.4, 1.7, 3.1, 7.2].some((x) => Number.isFinite(f({ x })))) return false;
    } catch {
      return false;
    }
    plot({ expr, label: `y = ${expr}`, color: plotted.length % 2 ? 'ivory' : 'cyan' });
    setNote('Grafik qo\'shildi.');
    return true;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || add(text)) return;
    setLoading(true);
    const reply = await askTutor(
      "Foydalanuvchi so'rovini bitta x o'zgaruvchili funksiya ifodasiga aylantir. FAQAT ifodani qaytar, masalan: x^2-3*x. Boshqa hech narsa yozma.",
      text,
    );
    if (!reply || !add(reply.replace(/[`$]/g, ''))) setNote("Tushunmadim. Ifoda yozing, masalan: x^2 - 3x yoki 2sin(x).");
    setLoading(false);
  };

  const first = problem.graph.functions?.[0]?.expr;
  const shortcuts = [
    ...(first ? [
      { label: 'Hosila grafigi', expr: null as string | null },
      { label: '|f(x)|', expr: `abs(${first})` },
      { label: 'f(x - 1)', expr: first.replace(/x/g, '(x-1)') },
    ] : []),
    { label: 'y = x', expr: 'x' },
  ];

  const derivative = () => {
    const f = compile(first!);
    plot({ expr: `((${first!.replace(/x/g, '(x+0.0001)')})-(${first!.replace(/x/g, '(x-0.0001)')}))/0.0002`, label: "f'(x)", color: 'cyan' });
    setNote(Number.isFinite(f({ x: 1 })) ? "Hosila grafigi: nollari ekstremum nuqtalar." : 'Hosila grafigi qo\'shildi.');
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Chap paneldagi chizma har qadamda o'zi yangilanadi. Qo'shimcha obyekt chizdiring:</p>
      <form onSubmit={submit} className="flex gap-2">
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="y = 2sin(x)" aria-label="Funksiya" />
        <button className="btn btn-primary" disabled={loading} aria-label="Chizish">{loading ? <Loader2 size={15} className="animate-spin" /> : <LineChart size={15} />}</button>
      </form>
      <div className="flex flex-wrap gap-2">
        {shortcuts.map((s) => (
          <button key={s.label} className="btn !py-1 text-xs" onClick={() => (s.expr ? add(s.expr) : derivative())}>{s.label}</button>
        ))}
      </div>
      {note && <p className="text-sm text-brand">{note}</p>}
      {plotted.length > 0 && <button className="btn w-full" onClick={() => { clearPlots(); setNote(''); }}><Trash2 size={14} /> Qo'shilganlarni o'chirish</button>}
    </div>
  );
}

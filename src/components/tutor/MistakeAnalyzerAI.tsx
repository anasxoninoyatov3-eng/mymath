import { useState } from 'react';
import { SearchCheck, Check, X, AlertTriangle, HelpCircle, Minus, RefreshCw } from 'lucide-react';
import { analyzeSolution, makeDrill, Drill, LineReport } from '@/lib/solve';
import { matches } from '@/lib/latex';
import { Tex } from '@/components/Tex';
import type { TutorContext } from './TutorHub';

const ICONS = {
  start: <Minus size={15} className="text-muted" />,
  ok: <Check size={15} className="text-mint" />,
  warning: <AlertTriangle size={15} className="text-spark" />,
  error: <X size={15} className="text-bad" />,
  unreadable: <HelpCircle size={15} className="text-muted" />,
  skipped: <Minus size={15} className="text-muted" />,
};

export function MistakeAnalyzerAI({ problem }: TutorContext) {
  const [text, setText] = useState(`${problem.condition}\n`);
  const [reports, setReports] = useState<LineReport[]>([]);
  const [drill, setDrill] = useState<Drill | null>(null);
  const [answer, setAnswer] = useState('');
  const [verdict, setVerdict] = useState<boolean | null>(null);

  const newDrill = () => { setDrill(makeDrill(problem.drill)); setAnswer(''); setVerdict(null); };

  const run = () => {
    const result = analyzeSolution(text.split('\n').filter((l) => l.trim()));
    setReports(result);
    if (result.some((r) => r.status === 'error' || r.status === 'warning')) newDrill();
    else setDrill(null);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Yechimingizni qatorma-qator yozing. Birinchi qator: berilgan shart. Ikki ildiz: <span className="font-mono">x=2 yoki x=3</span></p>
      <textarea className="field min-h-32 leading-7" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Yechim qatorlari" />
      <button className="btn btn-primary w-full" onClick={run}><SearchCheck size={15} /> Tekshirish</button>

      <ol className="space-y-1">
        {reports.map((r, i) => (
          <li key={i} className={`rounded-xl border px-3 py-2.5 ${r.status === 'error' ? 'border-bad/30 bg-bad-soft' : r.status === 'warning' ? 'border-spark/30 bg-spark-soft' : r.status === 'ok' ? 'border-mint/30 bg-mint-soft' : 'border-line'}`}>
            <div className="flex items-center gap-2 font-mono text-sm">{ICONS[r.status]}<span className="text-muted">{i + 1}</span> <span className={`break-all ${r.status === 'error' ? 'rounded-md bg-bad/10 px-1.5 text-bad line-through decoration-bad/50' : ''}`}>{r.line}</span></div>
            {r.status !== 'ok' && r.status !== 'start' && <p className="mt-1 text-xs text-muted">{r.message}</p>}
            {r.fix && <p className="mt-2 inline-block rounded-md bg-mint-soft px-2 py-1 font-mono text-xs font-bold text-good">To'g'risi: {r.fix}</p>}
          </li>
        ))}
      </ol>

      {drill && (
        <div className="rounded-2xl border border-spark/30 bg-spark-soft p-4">
          <p className="label">O'xshash mashq</p>
          <p className="my-2 text-sm"><Tex>{drill.question}</Tex></p>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setVerdict(matches(answer, drill.answer)); }}>
            <input className="field" value={answer} onChange={(e) => { setAnswer(e.target.value); setVerdict(null); }} placeholder="Javob" aria-label="Mashq javobi" />
            <button className="btn">OK</button>
            <button type="button" className="btn" onClick={newDrill} aria-label="Boshqa mashq"><RefreshCw size={14} /></button>
          </form>
          {verdict !== null && <p className={`mt-2 text-sm ${verdict ? 'text-good' : 'text-bad'}`}>{verdict ? "To'g'ri." : "Noto'g'ri, yana urinib ko'ring."}</p>}
        </div>
      )}
    </div>
  );
}

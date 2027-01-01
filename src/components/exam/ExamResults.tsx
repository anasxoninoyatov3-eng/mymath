import { Link } from 'react-router-dom';
import { Wrench, RotateCcw, ShieldAlert } from 'lucide-react';
import { report } from '@/lib/scoring';
import { useExamStore } from '@/store/examStore';

export function ExamResults() {
  const { answers, violations, blocked, reset } = useExamStore();
  const r = report(answers);
  const blank = r.items.filter((i) => !i.answered).length;
  const wrong = r.items.length - r.raw;

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
      {blocked && (
        <div className="mb-6 border border-bad bg-bad/15 p-4" role="alert">
          <p className="flex items-center gap-2 font-bold text-bad"><ShieldAlert size={18} /> Imtihon bloklandi</p>
          <p className="mt-1 text-sm">{blocked}. Javoblar shu holatida yopildi.</p>
        </div>
      )}
      <div className="sheet grid gap-px bg-rule sm:grid-cols-3">
        {[
          { label: 'Taxminiy Rasch ball', value: r.score.toFixed(1), tone: 'text-amber' },
          { label: 'Taxminiy daraja', value: r.grade, tone: 'text-cyan' },
          { label: "To'g'ri javoblar", value: `${r.raw} / ${r.total}`, tone: 'text-ivory' },
        ].map((s) => (
          <div key={s.label} className="bg-panel p-5">
            <p className="label">{s.label}</p>
            <p className={`mt-2 font-mono text-3xl font-bold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">Bu rasmiy natija emas: savollar qiyinligi taxminan belgilangan. Rasmiy Rasch bahosi barcha qatnashchilar javoblari asosida hisoblanadi. Bo'sh qoldirilgan: {blank}.</p>

      <div className="sheet p-5">
        <p className="label mb-4">Mavzular bo'yicha tahlil</p>
        <div className="space-y-3">
          {r.topics.map((t) => {
            const pct = Math.round((t.correct / t.total) * 100);
            return (
              <div key={t.topic}>
                <div className="flex justify-between text-sm"><span>{t.topic}</span><span className="font-mono text-muted">{t.correct}/{t.total} ({pct}%)</span></div>
                <div className="mt-1 h-2 bg-raised"><div className={`h-full ${pct < 50 ? 'bg-amber' : 'bg-cyan'}`} style={{ width: `${pct}%` }} /></div>
              </div>
            );
          })}
        </div>
      </div>

      {violations.length > 0 && (
        <div className="sheet p-5">
          <p className="label mb-2 flex items-center gap-2 !text-bad"><ShieldAlert size={14} /> Qoidabuzarliklar: {violations.length}</p>
          <ul className="max-h-40 overflow-y-auto font-mono text-xs text-muted">
            {violations.map((v, i) => <li key={i}>{new Date(v.at).toLocaleTimeString('uz-UZ')} {v.reason}</li>)}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {wrong > 0 && <Link to="/practice?review=1" className="btn btn-amber !py-3"><Wrench size={16} /> Xatolar ustida AI bilan ishlash ({wrong})</Link>}
        <button className="btn !py-3" onClick={reset}><RotateCcw size={16} /> Yangi urinish</button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lightbulb, Eye, Loader2, Sparkles } from 'lucide-react';
import { EXAM_QUESTIONS, Topic } from '@/data/examProblems';
import { gradeItems } from '@/lib/scoring';
import { makeDrill, DrillKind, Drill } from '@/lib/solve';
import { matches } from '@/lib/latex';
import { askTutor, ONE_HINT_RULE } from '@/lib/tutorApi';
import { useExamStore } from '@/store/examStore';
import { Tex } from '@/components/Tex';
import { MathKeypad } from '@/components/MathKeypad';

const DRILLS: Record<Topic, DrillKind> = {
  Algebra: 'quadratic', Geometriya: 'geometry', Trigonometriya: 'trig', Logarifm: 'log', 'Integral/Hosila': 'integral',
};

function Mistake({ no, missed }: { no: number; missed: string[] }) {
  const q = EXAM_QUESTIONS[no - 1];
  const [level, setLevel] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [drill, setDrill] = useState<Drill | null>(null);
  const [drillValue, setDrillValue] = useState('');
  const [ai, setAi] = useState('');
  const [loading, setLoading] = useState(false);

  const explain = async () => {
    setLoading(true);
    const reply = await askTutor(ONE_HINT_RULE, `Masala: ${q.text}\nYechim: ${q.solution}\nO'quvchi adashdi. Qaysi g'oyaga e'tibor berishi kerak?`);
    setAi(reply?.split('\n')[0] ?? 'AI serveri javob bermadi.');
    setLoading(false);
  };

  return (
    <article className="sheet space-y-3 p-4">
      <p className="label">{no}-topshiriq · {q.topic}</p>
      <p><Tex>{q.text}</Tex></p>

      {q.kind === 'choice' ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {q.options.map((opt, i) => {
            const picked = values.c === String(i);
            return (
              <button key={i} className={`btn !justify-start ${picked ? (i === q.correct ? '!border-good' : '!border-bad') : ''}`} onClick={() => setValues({ c: String(i) })}>
                <span className="font-mono">{'ABCD'[i]}</span> <Tex>{opt}</Tex>
              </button>
            );
          })}
        </div>
      ) : (
        q.parts.filter((p) => missed.includes(p.label)).map((p) => (
          <form key={p.label} className="space-y-2" onSubmit={(e) => { e.preventDefault(); setChecked((c) => ({ ...c, [p.label]: matches(values[p.label] ?? '', p.answer) })); }}>
            <p className="text-sm"><span className="font-mono text-amber">{p.label})</span> <Tex>{p.ask}</Tex></p>
            <div className="flex gap-2">
              <MathKeypad value={values[p.label] ?? ''} onChange={(v) => setValues((s) => ({ ...s, [p.label]: v }))} label={`${no}${p.label} qayta javob`} compact />
              <button className="btn self-start">Tekshirish</button>
            </div>
            {p.label in checked && <p className={`text-sm ${checked[p.label] ? 'text-good' : 'text-bad'}`}>{checked[p.label] ? "To'g'ri." : "Noto'g'ri."}</p>}
          </form>
        ))
      )}

      {level > 0 && <p className="border-l-2 border-amber bg-raised px-3 py-2 text-sm"><Tex>{q.hint}</Tex></p>}
      {level > 1 && <p className="border-l-2 border-cyan bg-raised px-3 py-2 text-sm"><Tex>{q.solution}</Tex></p>}
      {ai && <p className="border-l-2 border-cyan px-3 py-2 text-sm"><Tex>{ai}</Tex></p>}

      <div className="flex flex-wrap gap-2">
        {level < 2 && <button className="btn text-xs" onClick={() => setLevel(level + 1)}>{level ? <Eye size={14} /> : <Lightbulb size={14} />} {level ? 'Yechimni ko\'rish' : 'Maslahat'}</button>}
        <button className="btn text-xs" onClick={explain} disabled={loading}>{loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} AI izohi</button>
        <button className="btn text-xs" onClick={() => { setDrill(makeDrill(DRILLS[q.topic])); setDrillValue(''); }}>Mikro-mashq</button>
      </div>

      {drill && (
        <div className="border border-rule p-3">
          <p className="mb-2 text-sm"><Tex>{drill.question}</Tex></p>
          <MathKeypad value={drillValue} onChange={setDrillValue} label="Mikro-mashq javobi" compact />
          {drillValue && matches(drillValue, drill.answer) && <p className="mt-2 text-sm text-good">To'g'ri.</p>}
        </div>
      )}
    </article>
  );
}

export function ReviewBoard() {
  const { status, answers } = useExamStore();
  const missed = status === 'finished' ? gradeItems(answers).filter((i) => !i.correct) : [];
  const numbers = [...new Set(missed.map((i) => i.no))];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link to="/practice" className="btn"><ArrowLeft size={15} /> Amaliyot taxtasi</Link>
      <h1 className="text-2xl font-extrabold">Xatolar ustida ishlash</h1>
      {numbers.length === 0 && <p className="text-muted">Ko'rib chiqiladigan xato yo'q. Avval demo imtihonni yakunlang.</p>}
      {numbers.map((no) => <Mistake key={no} no={no} missed={missed.filter((i) => i.no === no).map((i) => i.key.slice(String(no).length))} />)}
    </div>
  );
}

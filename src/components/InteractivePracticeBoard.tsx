import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, CornerDownLeft, RotateCcw, ChevronRight, Lightbulb } from 'lucide-react';
import { PRACTICE_PROBLEMS, GraphSpec, PlotFn } from '@/data/practiceProblems';
import { FunctionPlot } from '@/components/FunctionPlot';
import { TutorHub, TutorContext } from '@/components/tutor/TutorHub';
import { MathKeypad } from '@/components/MathKeypad';
import { Tex } from '@/components/Tex';
import { matches } from '@/lib/latex';
import { useUserStore } from '@/userStore';
import { useSearchParams } from 'react-router-dom';

export function InteractivePracticeBoard() {
  const [params] = useSearchParams();
  const [index, setIndex] = useState(() => Math.max(0, PRACTICE_PROBLEMS.findIndex((p) => p.id === params.get('p'))));
  const [stepIndex, setStepIndex] = useState(0);
  const [input, setInput] = useState('');
  const [hintCount, setHintCount] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [extra, setExtra] = useState<PlotFn[]>([]);
  const [stuck, setStuck] = useState(false);
  const addXp = useUserStore((s) => s.addXp);

  const problem = PRACTICE_PROBLEMS[index];
  const step = problem.steps[stepIndex];
  const finished = stepIndex >= problem.steps.length;

  // a solved problem lights up its star on the learning road
  useEffect(() => {
    const { user, updateTopicProgress } = useUserStore.getState();
    if (finished && user) updateTopicProgress(problem.id, user.currentLevel, 100, true);
  }, [finished, problem.id]);

  const open = (i: number) => {
    setIndex(i); setStepIndex(0); setInput(''); setHintCount(0); setWrong(null); setExtra([]); setStuck(false);
  };

  // offer a micro-hint only after the student has been idle for a while
  useEffect(() => {
    setStuck(false);
    if (finished) return;
    const id = window.setTimeout(() => setStuck(true), 45000);
    return () => clearTimeout(id);
  }, [index, stepIndex, input, finished]);

  const graph = useMemo<GraphSpec>(() => {
    const solved = problem.steps.slice(0, stepIndex).map((s) => s.reveal ?? {});
    return {
      view: problem.graph.view,
      polygon: problem.graph.polygon,
      functions: [...(problem.graph.functions ?? []), ...solved.flatMap((r) => r.functions ?? []), ...extra],
      points: [...(problem.graph.points ?? []), ...solved.flatMap((r) => r.points ?? [])],
      shade: solved.map((r) => r.shade).filter(Boolean).pop(),
    };
  }, [problem, stepIndex, extra]);

  const submit = useCallback((value: string): boolean => {
    if (!step || !value.trim()) return false;
    if (matches(value, step.answer)) {
      setStepIndex((i) => i + 1); setInput(''); setHintCount(0); setWrong(null);
      addXp(5);
      return true;
    }
    const trap = step.traps?.find((t) => matches(value, t.value));
    setWrong(trap?.message ?? "Hozircha to'g'ri emas. Bitta maslahat oling yoki qayta hisoblang.");
    setStuck(true);
    return false;
  }, [step, addXp]);

  const showHint = useCallback(() => {
    setHintCount((n) => Math.min(n + 1, step?.hints.length ?? 0));
    setStuck(false);
  }, [step]);

  const context: TutorContext = {
    problem, step, stepIndex, hintCount, stuck, wrong,
    showHint, submit,
    plot: (fn) => setExtra((list) => [...list.filter((f) => f.expr !== fn.expr), fn]),
    clearPlots: () => setExtra([]),
    plotted: extra,
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)]">
      <section className="min-w-0 space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Masalalar">
          {PRACTICE_PROBLEMS.map((p, i) => (
            <button key={p.id} role="tab" aria-selected={i === index} onClick={() => open(i)} className={`btn shrink-0 !rounded-full text-xs ${i === index ? 'btn-primary' : ''}`}>
              <span className="font-mono">{String(i + 1).padStart(2, '0')}</span> {p.title}
            </button>
          ))}
        </div>

        <div className="card p-5">
          <p className="inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">{problem.topic}</p>
          <p className="mt-1 text-lg leading-relaxed"><Tex>{problem.statement}</Tex></p>
        </div>

        <div className="card overflow-hidden">
          <FunctionPlot graph={graph} resetKey={problem.id} />
        </div>

        <div className="card p-5">
          <ol className="space-y-2">
            {problem.steps.slice(0, stepIndex).map((s, i) => (
              <li key={i} className="flex gap-3 text-sm text-muted">
                <Check size={16} className="mt-0.5 shrink-0 text-mint" />
                <span><Tex>{s.ask}</Tex> <span className="text-fg">{s.done}</span></span>
              </li>
            ))}
          </ol>

          {finished ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span className="font-semibold text-good">Masala yechildi.</span>
              <button className="btn btn-primary" onClick={() => open((index + 1) % PRACTICE_PROBLEMS.length)}>Keyingi masala <ChevronRight size={16} /></button>
              <button className="btn" onClick={() => open(index)}><RotateCcw size={14} /> Qayta</button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="label">Qadam {stepIndex + 1} / {problem.steps.length}</p>
              <p className="text-base"><Tex>{step.ask}</Tex></p>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); submit(input); }}>
                <MathKeypad value={input} onChange={setInput} label="Qadam javobi" compact />
                <button className="btn btn-primary self-start" type="submit">Tekshirish <CornerDownLeft size={14} /></button>
              </form>
              {wrong && <p className="rounded-xl bg-bad-soft px-4 py-3 text-sm text-bad" role="alert"><Tex>{wrong}</Tex></p>}
              {stuck && hintCount < step.hints.length && (
                <button className="btn !border-spark !text-spark" onClick={showHint}><Lightbulb size={14} /> Qiynalyapsizmi? Bitta maslahat</button>
              )}
            </div>
          )}
        </div>
      </section>

      <TutorHub key={problem.id} context={context} />
    </div>
  );
}

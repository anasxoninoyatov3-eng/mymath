import { Flag } from 'lucide-react';
import { EXAM_QUESTIONS } from '@/data/examProblems';
import { answerKey } from '@/lib/scoring';
import { useExamStore } from '@/store/examStore';

const LETTERS = ['A', 'B', 'C', 'D'];

/** Answer sheet: bubbles for 1-35, jump tiles for the open part. */
export function OMRSheet({ onJump }: { onJump?: () => void }) {
  const { answers, current, flags, goto, answer } = useExamStore();
  const jump = (no: number) => { goto(no); onJump?.(); };

  return (
    <div>
      <p className="label mb-2">1-qism: javoblar varaqasi</p>
      <ul>
        {EXAM_QUESTIONS.filter((q) => q.kind === 'choice').map((q) => (
          <li key={q.no} className={`flex items-center gap-1.5 px-1 py-0.5 ${current === q.no ? 'bg-raised outline outline-1 outline-amber' : ''}`}>
            <button className="flex w-9 items-center gap-1 text-left font-mono text-xs" onClick={() => jump(q.no)} aria-label={`${q.no}-savolga o'tish`}>
              {q.no}{flags.includes(q.no) && <Flag size={10} className="text-cyan" />}
            </button>
            {LETTERS.map((l, i) => {
              const on = answers[answerKey(q.no)] === String(i);
              return (
                <button key={l} onClick={() => { answer(answerKey(q.no), String(i)); goto(q.no); }} aria-pressed={on} aria-label={`${q.no}-savol ${l}`}
                  className={`h-6 w-6 rounded-full border font-mono text-[10px] ${on ? 'border-amber bg-amber font-bold text-ink' : 'border-rule text-muted hover:border-cyan'}`}>
                  {l}
                </button>
              );
            })}
          </li>
        ))}
      </ul>
      <p className="label mb-2 mt-4">2-qism: ochiq topshiriqlar</p>
      <div className="grid grid-cols-5 gap-1">
        {EXAM_QUESTIONS.filter((q) => q.kind === 'open').map((q) => {
          const done = q.kind === 'open' ? q.parts.filter((p) => answers[answerKey(q.no, p.label)]?.trim()).length : 0;
          return (
            <button key={q.no} onClick={() => jump(q.no)}
              className={`btn !px-0 !py-1.5 font-mono text-xs ${done === 2 ? 'btn-amber' : done === 1 ? '!border-amber' : ''} ${current === q.no ? 'outline outline-2 outline-cyan' : ''}`}>
              {q.no}{flags.includes(q.no) && <Flag size={9} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

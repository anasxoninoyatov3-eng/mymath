import { useEffect, useState } from 'react';
import { Lightbulb, Loader2, Sparkles } from 'lucide-react';
import { Tex } from '@/components/Tex';
import { askTutor, ONE_HINT_RULE } from '@/lib/tutorApi';
import type { TutorContext } from './TutorHub';

export function StepSolverAI({ problem, step, stepIndex, hintCount, showHint, wrong }: TutorContext) {
  const [ai, setAi] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => { setAi(null); }, [stepIndex]);

  if (!step) return <p className="text-sm text-muted">Barcha qadamlar bajarildi. Keyingi masalaga o'ting.</p>;

  const deeper = async () => {
    setLoading(true);
    const reply = await askTutor(ONE_HINT_RULE, `Masala: ${problem.statement}\nHozirgi qadam: ${step.ask}\nBerilgan maslahatlar: ${step.hints.join(' ')}\nO'quvchi xatosi: ${wrong ?? 'yo\'q'}`);
    setAi(reply?.split('\n')[0] ?? "AI serveri hozir javob bermayapti. Yuqoridagi maslahatlardan foydalaning.");
    setLoading(false);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Maslahat faqat so'raganingizda, bir qatordan ochiladi.</p>
      {step.hints.slice(0, hintCount).map((h, i) => (
        <p key={`${stepIndex}-${i}`} className="border-l-2 border-amber bg-raised px-3 py-2 text-sm"><Tex>{h}</Tex></p>
      ))}
      {hintCount < step.hints.length ? (
        <button className="btn w-full" onClick={showHint}><Lightbulb size={15} /> Maslahat ({hintCount}/{step.hints.length})</button>
      ) : (
        <button className="btn w-full" onClick={deeper} disabled={loading}>
          {loading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} AI dan yana bitta qator
        </button>
      )}
      {ai && <p className="border-l-2 border-cyan bg-raised px-3 py-2 text-sm"><Tex>{ai}</Tex></p>}
    </div>
  );
}

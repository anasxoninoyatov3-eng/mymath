import { useState } from 'react';
import { ListOrdered, Mic, LineChart, SearchCheck } from 'lucide-react';
import type { PracticeProblem, Step, PlotFn } from '@/data/practiceProblems';
import { StepSolverAI } from './StepSolverAI';
import { VoiceAITutor } from './VoiceAITutor';
import { VisualAI } from './VisualAI';
import { MistakeAnalyzerAI } from './MistakeAnalyzerAI';

export interface TutorContext {
  problem: PracticeProblem;
  step: Step | undefined;
  stepIndex: number;
  hintCount: number;
  stuck: boolean;
  wrong: string | null;
  showHint: () => void;
  submit: (value: string) => boolean;
  plot: (fn: PlotFn) => void;
  clearPlots: () => void;
  plotted: PlotFn[];
}

const TABS = [
  { id: 'steps', label: 'Qadam-baqadam', icon: ListOrdered },
  { id: 'voice', label: 'Ovozli ustoz', icon: Mic },
  { id: 'visual', label: 'Vizual', icon: LineChart },
  { id: 'mistake', label: 'Xato analizator', icon: SearchCheck },
] as const;

export function TutorHub({ context }: { context: TutorContext }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('steps');
  return (
    <aside className="sheet flex min-h-[520px] flex-col xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)]">
      <div className="grid grid-cols-4 border-b border-rule" role="tablist" aria-label="AI rejimlari">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`flex flex-col items-center gap-1 border-b-2 px-1 py-3 text-[11px] font-semibold leading-tight ${tab === id ? 'border-amber text-amber' : 'border-transparent text-muted hover:text-ivory'}`}>
            <Icon size={17} />{label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4" role="tabpanel">
        {tab === 'steps' && <StepSolverAI {...context} />}
        {tab === 'voice' && <VoiceAITutor {...context} />}
        {tab === 'visual' && <VisualAI {...context} />}
        {tab === 'mistake' && <MistakeAnalyzerAI {...context} />}
      </div>
    </aside>
  );
}

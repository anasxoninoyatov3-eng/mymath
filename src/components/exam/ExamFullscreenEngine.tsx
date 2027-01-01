import { useCallback, useEffect, useRef, useState } from 'react';
import { Calculator, PenLine, Flag, ChevronLeft, ChevronRight, Maximize, ShieldAlert, LayoutList, X, Send, Clock } from 'lucide-react';
import { EXAM_QUESTIONS, EXAM_MINUTES } from '@/data/examProblems';
import { answerKey, gradeItems } from '@/lib/scoring';
import { useExamStore } from '@/store/examStore';
import { Tex } from '@/components/Tex';
import { MathKeypad } from '@/components/MathKeypad';
import { OMRSheet } from './OMRSheet';
import { ScientificCalculator } from './ScientificCalculator';
import { Scratchpad } from './Scratchpad';
import { ExamResults } from './ExamResults';

const LETTERS = ['A', 'B', 'C', 'D'];
const canFullscreen = () => !!document.documentElement.requestFullscreen;
const enterFullscreen = () => { document.documentElement.requestFullscreen?.().catch(() => {}); };

function Timer({ deadline, onExpire }: { deadline: number; onExpire: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => { if (left === 0) onExpire(); }, [left, onExpire]);
  const urgent = left <= 600;
  return (
    <div role="timer" className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-lg font-bold tabular-nums ${urgent ? 'animate-pulse border-bad/40 bg-bad-soft text-bad' : 'border-line bg-surface text-fg'}`}>
      <Clock size={16} />
      {String(Math.floor(left / 60)).padStart(3, '0')}:{String(left % 60).padStart(2, '0')}
    </div>
  );
}

/** Focus-integrity guard: leaving the exam in any way locks the attempt. */
function useProctor(active: boolean) {
  const [warning, setWarning] = useState('');
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);

  // Mounting onto a running attempt means the page was reloaded or left.
  useEffect(() => { useExamStore.getState().block('Imtihon sahifasidan chiqildi yoki sahifa yangilandi'); }, []);

  useEffect(() => {
    if (!active) return;
    const lock = (reason: string) => useExamStore.getState().block(reason);
    let pending = 0;
    const onVisibility = () => { if (document.hidden) lock("Boshqa oyna yoki yorliqqa o'tildi"); };
    // a moment's grace: browser pop-ups can take the focus and give it straight back
    const onBlur = () => {
      clearTimeout(pending);
      pending = window.setTimeout(() => { if (!document.hasFocus()) lock('Imtihon oynasi fokusdan chiqdi'); }, 1000);
    };
    const onFullscreen = () => {
      setFullscreen(!!document.fullscreenElement);
      if (!document.fullscreenElement) lock("To'liq ekran rejimidan chiqildi");
    };
    const block = (e: Event) => { e.preventDefault(); setWarning('Nusxalash, joylash va o\'ng tugma taqiqlangan'); };
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'p', 's'].includes(e.key.toLowerCase())) block(e);
    };
    const unload = (e: BeforeUnloadEvent) => e.preventDefault();
    const blocked = ['copy', 'cut', 'paste', 'contextmenu', 'dragstart', 'drop'];

    setFullscreen(!!document.fullscreenElement);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('fullscreenchange', onFullscreen);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', keys);
    window.addEventListener('beforeunload', unload);
    blocked.forEach((t) => document.addEventListener(t, block));
    return () => {
      clearTimeout(pending);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFullscreen);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', keys);
      window.removeEventListener('beforeunload', unload);
      blocked.forEach((t) => document.removeEventListener(t, block));
    };
  }, [active]);

  return { warning, fullscreen, dismiss: () => setWarning('') };
}

function Lobby() {
  const start = useExamStore((s) => s.start);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="card p-6 sm:p-10">
        <p className="inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">Imtihon rejimi</p>
        <h1 className="mt-2 text-3xl font-extrabold">Milliy Sertifikat: Matematika</h1>
        <dl className="mt-6 grid gap-3 sm:grid-cols-3">
          {[['1-qism', '1-35: test (A, B, C, D)'], ['2-qism', '36-45: ochiq, a va b'], ['Vaqt', `${EXAM_MINUTES} daqiqa`]].map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-canvas p-4"><dt className="label">{k}</dt><dd className="mt-1 text-sm font-semibold">{v}</dd></div>
          ))}
        </dl>
        <ul className="mt-6 space-y-2 text-sm text-muted">
          <li>Boshlaganingizda to'liq ekran rejimi yoqiladi.</li>
          <li className="text-bad">Boshqa oynaga o'tsangiz, to'liq ekrandan chiqsangiz yoki sahifani yangilasangiz, imtihon bloklanadi.</li>
          <li>Nusxalash, joylash va o'ng tugma o'chiriladi.</li>
          <li>Kalkulyator, qoralama va matematik klaviatura mavjud.</li>
        </ul>
        <button className="btn btn-primary mt-8 w-full !py-3" onClick={() => { enterFullscreen(); start(); }}>
          <Maximize size={17} /> Imtihonni boshlash
        </button>
      </div>
    </div>
  );
}

export function ExamFullscreenEngine() {
  const { status, deadline, current, answers, flags, violations, goto, answer, toggleFlag, finish } = useExamStore();
  const active = status === 'active';
  const { warning, fullscreen, dismiss } = useProctor(active);
  const [calc, setCalc] = useState(false);
  const [pad, setPad] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const main = useRef<HTMLDivElement>(null);

  const submit = useCallback(() => {
    finish();
    setConfirm(false); setCalc(false); setPad(false); setSheet(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, [finish]);

  useEffect(() => { main.current?.scrollTo(0, 0); }, [current]);
  // a locked attempt ends on its own, so leave full screen here too
  useEffect(() => {
    if (status === 'finished' && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, [status]);

  if (status === 'idle') return <Lobby />;
  if (status === 'finished') return <ExamResults />;

  const q = EXAM_QUESTIONS[current - 1];
  const unanswered = confirm ? gradeItems(answers).filter((i) => !i.answered).length : 0;

  return (
    <div className="fixed inset-0 z-50 flex select-none flex-col bg-canvas">
      <header className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-4 py-3">
        <span className="label mr-auto hidden sm:block">Milliy Sertifikat / Matematika</span>
        <Timer deadline={deadline} onExpire={submit} />
        {violations.length > 0 && <span className="flex items-center gap-1 font-mono text-xs text-bad" title="Qoidabuzarliklar"><ShieldAlert size={14} /> {violations.length}</span>}
        <button className={`btn !p-2 ${calc ? '!border-brand' : ''}`} onClick={() => setCalc((v) => !v)} aria-label="Kalkulyator"><Calculator size={16} /></button>
        <button className="btn !p-2" onClick={() => setPad(true)} aria-label="Qoralama"><PenLine size={16} /></button>
        <button className="btn !p-2 lg:hidden" onClick={() => setSheet(true)} aria-label="Javoblar varaqasi"><LayoutList size={16} /></button>
        <button className="btn btn-primary !py-2" onClick={() => setConfirm(true)}><Send size={14} /> Yakunlash</button>
      </header>

      <div className="flex items-center gap-2 border-b border-line bg-mint-soft px-4 py-1.5 text-xs font-bold text-good">
        <span className="h-2 w-2 rounded-full bg-mint" /> Nazorat faol: oynadan chiqsangiz imtihon bloklanadi
        <span className="ml-auto text-muted">{Object.values(answers).filter(Boolean).length} ta javob belgilangan</span>
      </div>

      {warning && (
        <div className="flex items-center gap-3 border-b border-bad/30 bg-bad-soft px-4 py-2 text-sm" role="alert">
          <ShieldAlert size={16} className="shrink-0 text-bad" /> <span className="flex-1">Ogohlantirish: {warning}.</span>
          <button onClick={dismiss} aria-label="Yopish"><X size={15} /></button>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <div ref={main} className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-8">
          <article className="card mx-auto max-w-2xl p-5 sm:p-8">
            <div className="flex items-center justify-between">
              <p className="label">{q.no}-topshiriq / {EXAM_QUESTIONS.length} &nbsp;·&nbsp; {q.topic}</p>
              <button className={`btn !py-1 text-xs ${flags.includes(q.no) ? '!border-brand text-brand' : ''}`} onClick={() => toggleFlag(q.no)} aria-pressed={flags.includes(q.no)}><Flag size={13} /> Belgilash</button>
            </div>
            <p className="mt-5 text-xl leading-relaxed"><Tex>{q.text}</Tex></p>

            {q.kind === 'choice' ? (
              <div className="mt-6 grid gap-2">
                {q.options.map((opt, i) => {
                  const on = answers[answerKey(q.no)] === String(i);
                  return (
                    <button key={i} onClick={() => answer(answerKey(q.no), String(i))} aria-pressed={on}
                      className={`flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition ${on ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:border-brand/50'}`}>
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border font-mono text-sm font-bold ${on ? 'border-brand bg-brand text-white' : 'border-line'}`}>{LETTERS[i]}</span>
                      <Tex>{opt}</Tex>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                {q.parts.map((p) => (
                  <div key={`${q.no}${p.label}`} className="rounded-2xl bg-canvas p-4">
                    <p className="mb-3"><span className="mr-2 font-mono font-bold text-brand">{p.label})</span><Tex>{p.ask}</Tex></p>
                    <MathKeypad value={answers[answerKey(q.no, p.label)] ?? ''} onChange={(v) => answer(answerKey(q.no, p.label), v)} label={`${q.no}${p.label} javobi`} compact />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-8 flex justify-between">
              <button className="btn" disabled={current === 1} onClick={() => goto(current - 1)}><ChevronLeft size={15} /> Oldingi</button>
              <button className="btn" disabled={current === EXAM_QUESTIONS.length} onClick={() => goto(current + 1)}>Keyingi <ChevronRight size={15} /></button>
            </div>
          </article>
        </div>

        <aside className="hidden w-64 shrink-0 overflow-y-auto border-l border-line bg-surface p-3 lg:block"><OMRSheet /></aside>
        {sheet && (
          <aside className="fixed inset-y-0 right-0 z-[52] w-72 overflow-y-auto border-l border-line bg-surface p-3 lg:hidden">
            <button className="btn mb-3 !p-2" onClick={() => setSheet(false)} aria-label="Yopish"><X size={15} /></button>
            <OMRSheet onJump={() => setSheet(false)} />
          </aside>
        )}
      </div>

      {calc && <ScientificCalculator onClose={() => setCalc(false)} />}
      {pad && <Scratchpad onClose={() => setPad(false)} />}

      {!fullscreen && canFullscreen() && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-canvas/95 p-4" role="alertdialog" aria-label="To'liq ekran talab qilinadi">
          <div className="card max-w-sm p-6 text-center">
            <ShieldAlert size={32} className="mx-auto text-brand" />
            <p className="mt-3 font-bold">Imtihon faqat to'liq ekranda davom etadi</p>
            <p className="mt-1 text-sm text-muted">Vaqt to'xtamaydi.</p>
            <div className="mt-4 flex justify-center"><Timer deadline={deadline} onExpire={submit} /></div>
            <button className="btn btn-primary mt-4 w-full" onClick={enterFullscreen}><Maximize size={15} /> To'liq ekranga qaytish</button>
            <button className="mt-3 text-xs text-muted underline" onClick={submit}>Imtihonni yakunlash</button>
          </div>
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 z-[65] grid place-items-center bg-fg/40 backdrop-blur-sm p-4" role="alertdialog" aria-label="Yakunlashni tasdiqlash">
          <div className="card max-w-sm p-6">
            <p className="font-bold">Imtihonni yakunlaysizmi?</p>
            <p className="mt-1 text-sm text-muted">Javobsiz bandlar: {unanswered}. Yakunlagach o'zgartirib bo'lmaydi.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn" onClick={() => setConfirm(false)}>Davom etish</button>
              <button className="btn btn-primary" onClick={submit}>Yakunlash</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

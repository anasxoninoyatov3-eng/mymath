import { useRef, useState } from 'react';
import { Keyboard, Delete } from 'lucide-react';
import { Formula } from '@/components/Tex';

// [shown, inserted, caret offset from the end of the insertion, accessible name]
type Key = [string, string, number, string];
const KEYS: { group: string; keys: Key[] }[] = [
  { group: 'Asosiy', keys: [
    ['\\frac{a}{b}', '\\frac{}{}', 3, 'kasr'], ['\\sqrt{x}', '\\sqrt{}', 1, 'kvadrat ildiz'], ['\\sqrt[n]{x}', '\\sqrt[3]{}', 1, 'n-darajali ildiz'],
    ['x^2', '^2', 0, 'kvadrat'], ['x^n', '^{}', 1, 'daraja'], ['x_n', '_{}', 1, 'indeks'],
    ['(\\,)', '()', 1, 'qavs'], ['|x|', '||', 1, 'modul'], ['\\cdot', '\\cdot ', 0, "ko'paytirish"], ['-', '-', 0, 'minus'],
  ] },
  { group: 'Trig / log', keys: [
    ['\\sin', '\\sin ', 0, 'sinus'], ['\\cos', '\\cos ', 0, 'kosinus'], ['\\text{tg}', '\\tg ', 0, 'tangens'], ['\\text{ctg}', '\\ctg ', 0, 'kotangens'],
    ['\\log_a', '\\log_{}', 1, 'logarifm'], ['\\ln', '\\ln ', 0, 'natural logarifm'], ['\\lg', '\\lg ', 0, "o'nli logarifm"], ['^\\circ', '^\\circ', 0, 'gradus'],
  ] },
  { group: 'Analiz / grek', keys: [
    ['\\int', '\\int ', 0, 'integral'], ['\\int_a^b', '\\int_{}^{}', 4, 'aniq integral'], ["f'", "'", 0, 'hosila'], ['\\infty', '\\infty ', 0, 'cheksizlik'],
    ['\\pi', '\\pi ', 0, 'pi'], ['\\alpha', '\\alpha ', 0, 'alfa'], ['\\beta', '\\beta ', 0, 'beta'], ['\\varphi', '\\varphi ', 0, 'fi'],
  ] },
];

interface Props { value: string; onChange: (v: string) => void; label: string; compact?: boolean }

export function MathKeypad({ value, onChange, label, compact = false }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(!compact);
  const [group, setGroup] = useState(0);

  const place = (next: string, caret: number) => {
    onChange(next);
    requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(caret, caret); });
  };
  const insert = (text: string, back: number) => {
    const el = input.current!;
    const start = el.selectionStart ?? value.length, end = el.selectionEnd ?? value.length;
    place(value.slice(0, start) + text + value.slice(end), start + text.length - back);
  };
  const erase = () => {
    const el = input.current!;
    const end = el.selectionEnd ?? value.length;
    const start = el.selectionStart === end ? Math.max(0, end - 1) : el.selectionStart!;
    place(value.slice(0, start) + value.slice(end), start);
  };

  return (
    <div className="min-w-0 flex-1">
      <div className="flex gap-2">
        <input ref={input} className="field" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Javob" aria-label={label} autoComplete="off" spellCheck={false} />
        <button type="button" className={`btn !px-2.5 ${open ? '!border-brand' : ''}`} onClick={() => setOpen((v) => !v)} aria-label="Matematik klaviatura" aria-expanded={open}><Keyboard size={16} /></button>
      </div>
      {/[\\^_]/.test(value) && <div className="mt-1 text-brand" aria-live="polite"><Formula tex={value} /></div>}
      {open && (
        <div className="mt-2 rounded-2xl border border-line bg-canvas p-3">
          <div className="mb-2 flex gap-3">
            {KEYS.map((k, i) => (
              <button type="button" key={k.group} onClick={() => setGroup(i)} className={`label ${i === group ? '!text-brand' : ''}`}>{k.group}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            {KEYS[group].keys.map(([tex, text, back, name]) => (
              <button type="button" key={name} className="btn h-10 min-w-11 !px-2 !py-1" onClick={() => insert(text, back)} aria-label={name} title={name}>
                <Formula tex={tex} />
              </button>
            ))}
            <button type="button" className="btn h-10 min-w-11 !px-2" onClick={erase} aria-label="O'chirish"><Delete size={16} /></button>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { X } from 'lucide-react';
import { evaluate, formatNumber } from '@/lib/expr';

const KEYS = [
  'sin(', 'cos(', 'tan(', 'ln(', 'lg(',
  'sqrt(', '^', '(', ')', 'pi',
  '7', '8', '9', '/', 'e',
  '4', '5', '6', '*', '!',
  '1', '2', '3', '-', 'C',
  '0', '.', '=', '+', 'DEL',
];
const SHOWN: Record<string, string> = { 'sqrt(': '√', pi: 'π', '*': '×', '/': '÷', 'sin(': 'sin', 'cos(': 'cos', 'tan(': 'tg', 'ln(': 'ln', 'lg(': 'lg' };

export function ScientificCalculator({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('');
  const [result, setResult] = useState('');
  const [degrees, setDegrees] = useState(true);

  const solve = () => {
    try { setResult(formatNumber(evaluate(text, undefined, { degrees }))); }
    catch (e) { setResult(e instanceof Error ? e.message : 'Xato'); }
  };
  const press = (k: string) => {
    if (k === '=') return solve();
    if (k === 'C') { setText(''); setResult(''); return; }
    if (k === 'DEL') return setText((t) => t.replace(/(sin\(|cos\(|tan\(|sqrt\(|ln\(|lg\(|pi|.)$/, ''));
    setText((t) => t + k);
  };

  return (
    <div className="card fixed bottom-4 right-4 z-[60] w-72 p-3 shadow-2xl" role="dialog" aria-label="Ilmiy kalkulyator">
      <div className="mb-2 flex items-center justify-between">
        <span className="label">Kalkulyator</span>
        <button className="label !text-brand" onClick={() => setDegrees((d) => !d)}>{degrees ? 'DEG' : 'RAD'}</button>
        <button onClick={onClose} aria-label="Yopish"><X size={16} /></button>
      </div>
      <input className="field text-right" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && solve()} aria-label="Ifoda" />
      <div className="h-7 overflow-hidden py-1 text-right font-mono text-brand">{result}</div>
      <div className="grid grid-cols-5 gap-1">
        {KEYS.map((k) => (
          <button key={k} className={`btn !px-0 !py-1.5 font-mono text-xs ${k === '=' ? 'btn-primary' : ''}`} onClick={() => press(k)}>{SHOWN[k] ?? k}</button>
        ))}
      </div>
    </div>
  );
}

import { compile, normalize, formatNumber, Compiled } from '@/lib/expr';

const LO = -60, HI = 60, STEP = 0.01;

export function findRoots(f: (x: number) => number): number[] {
  const roots: number[] = [];
  const add = (x: number) => {
    const r = Math.abs(x - Math.round(x * 1e6) / 1e6) < 1e-6 ? Math.round(x * 1e6) / 1e6 : x;
    if (!roots.some((q) => Math.abs(q - r) < 1e-3)) roots.push(r);
  };
  const n = Math.round((HI - LO) / STEP);
  let p2 = NaN, p1 = NaN;
  for (let i = 0; i <= n; i++) {
    const x = LO + i * STEP;
    const y = f(x);
    if (y === 0) add(x);
    else if (Number.isFinite(y) && Number.isFinite(p1) && y * p1 < 0) {
      let a = x - STEP, b = x, fa = p1;
      for (let k = 0; k < 60; k++) {
        const m = (a + b) / 2, fm = f(m);
        if (fa * fm <= 0) b = m;
        else { a = m; fa = fm; }
      }
      const m = (a + b) / 2;
      if (Math.abs(f(m)) < 1e-4) add(m); // rejects poles such as 1/x
    } else if (Number.isFinite(y) && Math.abs(p1) <= Math.abs(y) && Math.abs(p1) < Math.abs(p2)) {
      // touching root (double root): refine the local minimum of |f|
      let a = x - 2 * STEP, b = x;
      for (let k = 0; k < 60; k++) {
        const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3;
        if (Math.abs(f(m1)) < Math.abs(f(m2))) b = m2;
        else a = m1;
      }
      if (Math.abs(f(a)) < 1e-8) add(a);
    }
    p2 = p1;
    p1 = y;
  }
  return roots.sort((a, b) => a - b);
}

type Relation = '=' | '<' | '>' | '<=' | '>=';
interface Statement {
  kind: 'equation' | 'inequality' | 'expression';
  roots: number[];
  truth?: boolean[];
  values?: number[];
}

const SAMPLES = Array.from({ length: 241 }, (_, i) => -12 + i * 0.1 + 0.0137);

const clean = (line: string) =>
  normalize(line).replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/[₁₂₃]/g, '').trim();

function holds(a: number, rel: Relation, b: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  if (rel === '<') return a < b;
  if (rel === '>') return a > b;
  if (rel === '<=') return a <= b;
  if (rel === '>=') return a >= b;
  return a === b;
}

function parseStatement(line: string): Statement {
  const parts = clean(line).split(/\s*(?:;|\byoki\b|\bor\b)\s*/i).filter(Boolean);
  if (!parts.length) throw new Error("Qator bo'sh");

  const parsed = parts.map((part) => {
    const m = /^(.*?)(<=|>=|=|<|>)(.*)$/.exec(part);
    if (!m) return { rel: null, l: compile(part), r: null as Compiled | null };
    return { rel: m[2] as Relation, l: compile(m[1]), r: compile(m[3]) };
  });

  if (parsed.every((p) => p.rel === null)) {
    const f = parsed[0].l;
    return { kind: 'expression', roots: [], values: SAMPLES.map((x) => f({ x })) };
  }
  if (parsed.every((p) => p.rel === '=')) {
    const roots = parsed.flatMap((p) => findRoots((x) => p.l({ x }) - p.r!({ x })));
    return { kind: 'equation', roots: [...new Set(roots)].sort((a, b) => a - b) };
  }
  return {
    kind: 'inequality',
    roots: [],
    truth: SAMPLES.map((x) => parsed.some((p) => p.rel && holds(p.l({ x }), p.rel, p.r!({ x })))),
  };
}

const sameRoots = (a: number[], b: number[]) =>
  a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-3);

function equivalent(ref: Statement, next: Statement): boolean {
  if (ref.kind !== next.kind) return false;
  if (ref.kind === 'equation') return sameRoots(ref.roots, next.roots);
  if (ref.kind === 'inequality') return ref.truth!.every((v, i) => v === next.truth![i]);
  return ref.values!.every((v, i) => {
    const w = next.values![i];
    return !Number.isFinite(v) || !Number.isFinite(w) || Math.abs(v - w) < 1e-6 * Math.max(1, Math.abs(v));
  });
}

/** If flipping exactly one + / - repairs the line, it was a sign error. */
function findSignFix(ref: Statement, line: string): string | null {
  const s = clean(line);
  const spots: [number, string][] = [];
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '+') spots.push([i, s.slice(0, i) + '-' + s.slice(i + 1)]);
    if (s[i] === '-') spots.push([i, s.slice(0, i) + '+' + s.slice(i + 1)]);
  }
  // A missing minus in front of a side or a number: "x = 2" instead of "x = -2".
  for (const m of s.matchAll(/(^|=|<|>)\s*(?=[\dx(])/g)) {
    const at = m.index! + m[0].length;
    spots.push([at, s.slice(0, at) + '-' + s.slice(at)]);
  }
  for (const [, candidate] of spots) {
    try {
      if (equivalent(ref, parseStatement(candidate))) return candidate;
    } catch { /* not a valid line */ }
  }
  return null;
}

export interface LineReport {
  line: string;
  status: 'start' | 'ok' | 'warning' | 'error' | 'unreadable' | 'skipped';
  message: string;
  fix?: string;
}

const list = (r: number[]) => (r.length ? r.map((v) => formatNumber(Number(v.toFixed(3)))).join('; ') : "ildiz yo'q");

/** Check a worked solution line by line; the first line is the given condition. */
export function analyzeSolution(lines: string[]): LineReport[] {
  const reports: LineReport[] = [];
  let ref: Statement | null = null;
  let broken = false;

  for (const line of lines) {
    if (broken) { reports.push({ line, status: 'skipped', message: 'Avval yuqoridagi xatoni tuzating' }); continue; }
    let st: Statement;
    try {
      st = parseStatement(line);
    } catch (e) {
      reports.push({ line, status: 'unreadable', message: e instanceof Error ? e.message : "O'qib bo'lmadi" });
      continue;
    }
    if (!ref) {
      ref = st;
      reports.push({ line, status: 'start', message: 'Berilgan shart' });
      continue;
    }
    if (equivalent(ref, st)) {
      reports.push({ line, status: 'ok', message: 'Teng kuchli' });
      continue;
    }
    const extra = st.kind === 'equation' && ref.kind === 'equation'
      && ref.roots.every((r) => st.roots.some((q) => Math.abs(q - r) < 1e-3))
      && st.roots.length > ref.roots.length;
    const fix = findSignFix(ref, line);
    if (extra && !fix) {
      const alien = st.roots.filter((q) => !ref!.roots.some((r) => Math.abs(q - r) < 1e-3));
      reports.push({ line, status: 'warning', message: `Chet ildiz paydo bo'ldi: ${list(alien)}. Aniqlanish sohasini tekshiring.` });
      continue;
    }
    broken = true;
    const detail = st.kind === 'equation' && ref.kind === 'equation'
      ? `Oldingi ildizlar: ${list(ref.roots)}. Bu qatorda: ${list(st.roots)}.`
      : 'Bu qator oldingisiga teng emas.';
    reports.push({
      line,
      status: 'error',
      message: fix ? `Ishora xatosi. ${detail}` : `Formula yoki hisoblash xatosi. ${detail}`,
      fix: fix ?? undefined,
    });
  }
  return reports;
}

export type DrillKind = 'linear' | 'quadratic' | 'exponent' | 'log' | 'trig' | 'derivative' | 'geometry' | 'integral';
export interface Drill { question: string; answer: string }

const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));

export function makeDrill(kind: DrillKind): Drill {
  const a = rnd(2, 6), b = rnd(2, 9);
  switch (kind) {
    case 'linear': {
      const x = rnd(-6, 9);
      return { question: `$${a}x - ${b} = ${a * x - b}$ tenglamani yeching.`, answer: `${x}` };
    }
    case 'quadratic': {
      const p = rnd(1, 5), q = p + rnd(1, 4);
      return { question: `$x^2 - ${p + q}x + ${p * q} = 0$ tenglamaning katta ildizini toping.`, answer: `${q}` };
    }
    case 'exponent': {
      const n = rnd(2, 5);
      return { question: `$2^{x+1} = ${2 ** (n + 1)}$ tenglamani yeching.`, answer: `${n}` };
    }
    case 'log': {
      const n = rnd(2, 4);
      return { question: `$\\log_2 (x - ${b}) = ${n}$ tenglamani yeching.`, answer: `${2 ** n + b}` };
    }
    case 'trig': {
      const [t, v] = [['\\sin 30^\\circ', '1/2'], ['\\cos 60^\\circ', '1/2'], ['\\text{tg}\\,45^\\circ', '1'], ['\\sin 90^\\circ', '1']][rnd(0, 3)];
      return { question: `$${a} \\cdot ${t}$ ni hisoblang.`, answer: `${a}*${v}` };
    }
    case 'derivative':
      return { question: `$f(x) = ${a}x^2 - ${b}x$. $f'(1)$ ni toping.`, answer: `${2 * a - b}` };
    case 'geometry': {
      const k = rnd(1, 5);
      return { question: `Katetlari $${3 * k}$ va $${4 * k}$ bo'lgan to'g'ri burchakli uchburchak gipotenuzasini toping.`, answer: `${5 * k}` };
    }
    case 'integral':
      return { question: `$\\int_0^{${a}} 2x\\,dx$ ni hisoblang.`, answer: `${a * a}` };
  }
}

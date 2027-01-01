/** Small safe math parser (no eval). Supports implicit multiplication: 2x, 3sin(x), (x+1)(x-1). */
export type Scope = Record<string, number>;
export type Compiled = (scope?: Scope) => number;

const FUNCS: Record<string, (v: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, tg: Math.tan,
  ctg: (v) => 1 / Math.tan(v), cot: (v) => 1 / Math.tan(v),
  asin: Math.asin, arcsin: Math.asin, acos: Math.acos, arccos: Math.acos,
  atan: Math.atan, arctan: Math.atan, arctg: Math.atan,
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, exp: Math.exp,
  ln: Math.log, lg: Math.log10, log: Math.log10,
};
const TRIG_IN = new Set(['sin', 'cos', 'tan', 'tg', 'ctg', 'cot']);
const TRIG_OUT = new Set(['asin', 'arcsin', 'acos', 'arccos', 'atan', 'arctan', 'arctg']);
const NAMES = [...Object.keys(FUNCS), 'pi'].sort((a, b) => b.length - a.length);

type Token = { t: 'num'; v: number } | { t: 'name'; v: string } | { t: 'op'; v: string };

export function normalize(src: string): string {
  return src
    .replace(/[−–—]/g, '-')
    .replace(/[·×∙]/g, '*')
    .replace(/÷/g, '/')
    .replace(/√/g, 'sqrt')
    .replace(/π/g, 'pi')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/°/g, '')
    .replace(/(\d),(\d)/g, '$1.$2');
}

function tokenize(src: string): Token[] {
  const s = normalize(src);
  const out: Token[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = /^(\d+(\.\d+)?|\.\d+)/.exec(s.slice(i));
    if (num) { out.push({ t: 'num', v: Number(num[0]) }); i += num[0].length; continue; }
    if (/[a-zA-Z]/.test(c)) {
      const rest = s.slice(i);
      const known = NAMES.find((n) => rest.startsWith(n));
      out.push({ t: 'name', v: known ?? c });
      i += known ? known.length : 1;
      continue;
    }
    if ('+-*/^()|!_'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    throw new Error(`Noma'lum belgi: ${c}`);
  }
  return out;
}

export function compile(src: string, options: { degrees?: boolean } = {}): Compiled {
  const tokens = tokenize(src);
  let pos = 0;
  let absDepth = 0;
  const rad = options.degrees ? Math.PI / 180 : 1;

  const peek = () => tokens[pos];
  const isOp = (v: string) => { const t = tokens[pos]; return !!t && t.t === 'op' && t.v === v; };
  const eat = (v: string) => {
    if (!isOp(v)) throw new Error(`"${v}" kutilgan edi`);
    pos++;
  };
  const startsFactor = () => {
    const t = peek();
    if (!t) return false;
    return t.t !== 'op' || t.v === '(' || (t.v === '|' && absDepth === 0);
  };

  function expr(): Compiled {
    let left = term();
    while (isOp('+') || isOp('-')) {
      const op = (tokens[pos++] as { v: string }).v;
      const a = left, b = term();
      left = op === '+' ? (s) => a(s) + b(s) : (s) => a(s) - b(s);
    }
    return left;
  }

  function term(): Compiled {
    let left = unary();
    for (;;) {
      const a = left;
      if (isOp('*')) { pos++; const b = unary(); left = (s) => a(s) * b(s); }
      else if (isOp('/')) { pos++; const b = unary(); left = (s) => a(s) / b(s); }
      else if (startsFactor()) { const b = power(); left = (s) => a(s) * b(s); }
      else return left;
    }
  }

  function unary(): Compiled {
    if (isOp('-')) { pos++; const a = unary(); return (s) => -a(s); }
    if (isOp('+')) { pos++; return unary(); }
    return power();
  }

  function power(): Compiled {
    let base = primary();
    while (isOp('!')) {
      pos++;
      const a = base;
      base = (s) => {
        const n = a(s);
        if (n < 0 || n > 170 || !Number.isInteger(n)) return NaN;
        let r = 1;
        for (let k = 2; k <= n; k++) r *= k;
        return r;
      };
    }
    if (isOp('^')) {
      pos++;
      const a = base, b = unary();
      return (s) => a(s) ** b(s);
    }
    return base;
  }

  /** Argument of a function written without brackets: "sin 2x" means sin(2x). */
  function bareArg(): Compiled {
    let v = unary();
    while (peek() && (peek().t === 'num' || (peek().t === 'name' && !(( peek() as { v: string }).v in FUNCS)))) {
      const a = v, b = power();
      v = (s) => a(s) * b(s);
    }
    return v;
  }

  function primary(): Compiled {
    const t = tokens[pos];
    if (!t) throw new Error("Ifoda to'liq emas");
    if (t.t === 'num') { pos++; return () => t.v; }
    if (t.t === 'op') {
      if (t.v === '(') { pos++; const v = expr(); eat(')'); return v; }
      if (t.v === '|') {
        pos++; absDepth++;
        const v = expr();
        absDepth--; eat('|');
        return (s) => Math.abs(v(s));
      }
      throw new Error(`Kutilmagan belgi: ${t.v}`);
    }
    pos++;
    if (t.v === 'pi') return () => Math.PI;
    if (t.v in FUNCS) {
      const fn = FUNCS[t.v];
      let base: Compiled | null = null;
      let exponent: Compiled | null = null;
      if (t.v === 'log' && isOp('_')) { pos++; base = primary(); }
      if (isOp('^')) { pos++; exponent = primary(); }
      const arg = isOp('(') ? primary() : bareArg();
      let call: Compiled;
      if (base) { const b = base; call = (s) => Math.log(arg(s)) / Math.log(b(s)); }
      else if (TRIG_IN.has(t.v)) call = (s) => fn(arg(s) * rad);
      else if (TRIG_OUT.has(t.v)) call = (s) => fn(arg(s)) / rad;
      else call = (s) => fn(arg(s));
      if (exponent) { const e = exponent; return (s) => call(s) ** e(s); }
      return call;
    }
    if (t.v === 'e') return (s) => s?.e ?? Math.E;
    const name = t.v;
    return (s) => s?.[name] ?? NaN;
  }

  const result = expr();
  if (pos < tokens.length) throw new Error('Ifodada ortiqcha belgi bor');
  return result;
}

export function evaluate(src: string, scope?: Scope, options?: { degrees?: boolean }): number {
  return compile(src, options)(scope);
}

export function formatNumber(v: number): string {
  if (!Number.isFinite(v)) return 'aniqlanmagan';
  return String(Number(v.toFixed(8)));
}

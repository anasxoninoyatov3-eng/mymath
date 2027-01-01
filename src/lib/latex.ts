import { evaluate } from '@/lib/expr';

/** Read a {...} group (or a single character) starting at index i. */
function group(s: string, i: number): [string, number] {
  while (s[i] === ' ') i++;
  if (s[i] !== '{') return [s[i] ?? '', i + 1];
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') depth++;
    if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
  }
  return [s.slice(i + 1), s.length];
}

/** Convert the LaTeX produced by the math keypad into a parser expression. */
export function latexToExpr(input: string): string {
  const s = input
    .replace(/\\(left|right)/g, '')
    .replace(/\\[,;! ]/g, '')
    .replace(/\^\s*\{?\s*\\circ\s*\}?/g, '')
    .replace(/\\[dt]frac/g, '\\frac');

  let out = '';
  let i = 0;
  while (i < s.length) {
    if (s.startsWith('\\frac', i)) {
      const [a, j] = group(s, i + 5);
      const [b, k] = group(s, j);
      out += `((${latexToExpr(a)})/(${latexToExpr(b)}))`;
      i = k;
    } else if (s.startsWith('\\sqrt', i)) {
      let j = i + 5;
      let degree = '';
      if (s[j] === '[') {
        const end = s.indexOf(']', j);
        degree = s.slice(j + 1, end);
        j = end + 1;
      }
      const [a, k] = group(s, j);
      out += degree ? `((${latexToExpr(a)})^(1/(${latexToExpr(degree)})))` : `sqrt(${latexToExpr(a)})`;
      i = k;
    } else if (s[i] === '\\') {
      const m = /^\\([a-zA-Z]+|[{}|%])/.exec(s.slice(i));
      const name = m?.[1] ?? '';
      const map: Record<string, string> = {
        cdot: '*', times: '*', div: '/', pi: 'pi', '{': '(', '}': ')', '|': '|',
        sin: 'sin', cos: 'cos', tan: 'tan', tg: 'tg', ctg: 'ctg', cot: 'cot',
        ln: 'ln', lg: 'lg', log: 'log', arcsin: 'arcsin', arccos: 'arccos', arctg: 'arctg',
      };
      if (!(name in map)) throw new Error(`Javobda \\${name} belgisini hisoblab bo'lmaydi`);
      out += map[name];
      i += 1 + name.length;
    } else if (s[i] === '{') {
      const [a, j] = group(s, i);
      out += `(${latexToExpr(a)})`;
      i = j;
    } else {
      out += s[i];
      i++;
    }
  }
  return out;
}

export function latexValue(input: string): number {
  if (!input.trim()) return NaN;
  try {
    return evaluate(latexToExpr(input));
  } catch {
    return NaN;
  }
}

export function matches(input: string, expected: string, tolerance = 1e-4): boolean {
  const got = latexValue(input);
  const want = evaluate(expected);
  return Number.isFinite(got) && Math.abs(got - want) <= tolerance * Math.max(1, Math.abs(want));
}

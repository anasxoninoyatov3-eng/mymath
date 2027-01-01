import type { DrillKind } from '@/lib/solve';

export interface PlotFn { expr: string; label?: string; color?: 'amber' | 'cyan' | 'ivory' }
export interface PlotPoint { x: number; y: number; label?: string }
export interface GraphSpec {
  view: [number, number, number, number]; // xMin, xMax, yMin, yMax
  functions?: PlotFn[];
  points?: PlotPoint[];
  polygon?: [number, number][];
  shade?: { expr: string; from: number; to: number };
}
export interface Step {
  ask: string;
  answer: string;
  hints: string[];
  done: string;
  traps?: { value: string; message: string }[];
  /** Extra objects revealed on the graph once this step is solved. */
  reveal?: Partial<Omit<GraphSpec, 'view'>>;
}
export interface PracticeProblem {
  id: string;
  topic: string;
  title: string;
  statement: string;
  graph: GraphSpec;
  /** Starting line for the mistake analyser. */
  condition: string;
  drill: DrillKind;
  steps: Step[];
}

export const PRACTICE_PROBLEMS: PracticeProblem[] = [
  {
    id: 'quad', topic: 'Algebra', title: 'Kvadrat tenglama', drill: 'quadratic',
    statement: '$x^2 - 5x + 6 = 0$ tenglama ildizlarining kvadratlari yig\'indisini toping.',
    condition: 'x^2 - 5x + 6 = 0',
    graph: { view: [-2, 7, -3, 8], functions: [{ expr: 'x^2-5x+6', label: 'y = x²−5x+6', color: 'amber' }] },
    steps: [
      { ask: 'Diskriminant $D = b^2 - 4ac$ nechaga teng?', answer: '1', hints: ['$a=1,\\ b=-5,\\ c=6$.', '$D = (-5)^2 - 4\\cdot 1\\cdot 6$.'], done: 'D musbat: ikkita ildiz bor.', traps: [{ value: '49', message: '$-4ac$ hadining ishorasi adashdi.' }] },
      { ask: 'Kichik ildiz $x_1$ ni toping.', answer: '2', hints: ['$x = \\dfrac{-b \\pm \\sqrt{D}}{2a}$.', '$x_1 = \\dfrac{5 - 1}{2}$.'], done: 'Grafik Ox o\'qini shu yerda kesadi.', traps: [{ value: '-3', message: '$-b = +5$ bo\'lishi kerak.' }], reveal: { points: [{ x: 2, y: 0, label: 'x₁' }] } },
      { ask: 'Katta ildiz $x_2$ ni toping.', answer: '3', hints: ['Viyet: $x_1 + x_2 = 5$.'], done: 'Ikkala ildiz topildi.', reveal: { points: [{ x: 3, y: 0, label: 'x₂' }] } },
      { ask: '$x_1^2 + x_2^2$ nechaga teng?', answer: '13', hints: ['$x_1^2+x_2^2 = (x_1+x_2)^2 - 2x_1x_2$.', '$25 - 2\\cdot 6$.'], done: 'Javob: 13.', traps: [{ value: '25', message: '$-2x_1x_2$ hadi unutildi.' }] },
    ],
  },
  {
    id: 'vertex', topic: 'Algebra', title: 'Parabola uchi', drill: 'derivative',
    statement: '$y = -x^2 + 4x + 5$ funksiyaning eng katta qiymati va nollari orasidagi masofani toping.',
    condition: '-x^2 + 4x + 5 = 0',
    graph: { view: [-4, 8, -4, 12], functions: [{ expr: '-x^2+4x+5', label: 'y = −x²+4x+5', color: 'amber' }] },
    steps: [
      { ask: 'Parabola uchining abssissasi $x_0$ ni toping.', answer: '2', hints: ['$x_0 = -\\dfrac{b}{2a}$.'], done: 'Simmetriya o\'qi topildi.', traps: [{ value: '-2', message: '$a = -1$ manfiy, ishorani tekshiring.' }] },
      { ask: 'Eng katta qiymat $y(x_0)$ nechaga teng?', answer: '9', hints: ['$x = 2$ ni funksiyaga qo\'ying.'], done: 'Uch nuqtasi (2; 9).', reveal: { points: [{ x: 2, y: 9, label: 'uch (2; 9)' }] } },
      { ask: 'Funksiya nollari orasidagi masofani toping.', answer: '6', hints: ['$x^2 - 4x - 5 = 0$ ni yeching.', 'Ildizlar: $-1$ va $5$.'], done: 'Javob: eng katta qiymat 9, masofa 6.', reveal: { points: [{ x: -1, y: 0, label: '−1' }, { x: 5, y: 0, label: '5' }] } },
    ],
  },
  {
    id: 'log', topic: 'Logarifm', title: 'Logarifmik tenglama', drill: 'log',
    statement: '$\\log_2 x + \\log_2 (x-2) = 3$ tenglamani yeching.',
    condition: 'log_2(x) + log_2(x-2) = 3',
    graph: { view: [-1, 9, -3, 7], functions: [{ expr: 'log_2(x)+log_2(x-2)', label: 'chap tomon', color: 'amber' }, { expr: '3', label: 'y = 3', color: 'cyan' }] },
    steps: [
      { ask: 'Aniqlanish sohasi $x > a$. $a$ ni toping.', answer: '2', hints: ['Har ikkala argument musbat bo\'lsin.', '$x>0$ va $x-2>0$.'], done: 'Soha: x > 2.', traps: [{ value: '0', message: '$x - 2 > 0$ shartini ham oling.' }] },
      { ask: '$x(x-2) = c$ ko\'rinishida $c$ nechaga teng?', answer: '8', hints: ['$\\log_a b + \\log_a c = \\log_a (bc)$.', '$c = 2^3$.'], done: 'x² − 2x − 8 = 0.', traps: [{ value: '6', message: '$2^3 = 8$, $2\\cdot 3$ emas.' }, { value: '9', message: 'Asos 2, daraja 3: $2^3$.' }] },
      { ask: 'Tenglamaning ildizini yozing.', answer: '4', hints: ['Ildizlar $4$ va $-2$.', 'Sohaga tushmaydiganini tashlang.'], done: 'Javob: x = 4.', traps: [{ value: '-2', message: '$-2$ chet ildiz: sohaga kirmaydi.' }], reveal: { points: [{ x: 4, y: 3, label: 'x = 4' }] } },
    ],
  },
  {
    id: 'trig', topic: 'Trigonometriya', title: 'Trigonometrik tenglama', drill: 'trig',
    statement: '$2\\sin^2 x - 3\\sin x + 1 = 0$ tenglamaning $[0;\\,2\\pi]$ kesmadagi ildizlari yig\'indisini toping.',
    condition: '2sin^2(x) - 3sin(x) + 1 = 0',
    graph: { view: [-0.5, 6.8, -1.5, 6.5], functions: [{ expr: '2sin(x)^2-3sin(x)+1', label: 'y = 2sin²x−3sinx+1', color: 'amber' }] },
    steps: [
      { ask: '$t = \\sin x$ desak, $t$ ning kichik qiymati?', answer: '1/2', hints: ['$2t^2 - 3t + 1 = 0$.'], done: 't = 1/2 yoki t = 1.' },
      { ask: 'Kesmada nechta ildiz bor?', answer: '3', hints: ['$\\sin x = \\tfrac12$ ikki marta, $\\sin x = 1$ bir marta.'], done: 'Uchta ildiz.', traps: [{ value: '2', message: '$\\sin x = 1$ ildizini ham sanang.' }], reveal: { points: [{ x: Math.PI / 6, y: 0, label: 'π/6' }, { x: Math.PI / 2, y: 0, label: 'π/2' }, { x: (5 * Math.PI) / 6, y: 0, label: '5π/6' }] } },
      { ask: 'Ildizlar yig\'indisini toping (pi deb yozish mumkin).', answer: '3pi/2', hints: ['$\\dfrac{\\pi}{6} + \\dfrac{\\pi}{2} + \\dfrac{5\\pi}{6}$.'], done: 'Javob: 3π/2.' },
    ],
  },
  {
    id: 'triangle', topic: 'Geometriya', title: 'To\'g\'ri burchakli uchburchak', drill: 'geometry',
    statement: 'Katetlari $6$ va $8$ bo\'lgan to\'g\'ri burchakli uchburchakka ichki chizilgan aylana radiusini toping.',
    condition: '(6 + 8 - 10)/2 = x',
    graph: { view: [-3, 12, -2, 9], polygon: [[0, 0], [8, 0], [0, 6]] },
    steps: [
      { ask: 'Gipotenuza $c$ ni toping.', answer: '10', hints: ['$c^2 = a^2 + b^2$.'], done: 'c = 10.', traps: [{ value: '14', message: 'Katetlar emas, ularning kvadratlari qo\'shiladi.' }] },
      { ask: 'Yuzani toping.', answer: '24', hints: ['$S = \\dfrac{ab}{2}$.'], done: 'S = 24.', traps: [{ value: '48', message: '2 ga bo\'lish unutildi.' }] },
      { ask: 'Ichki chizilgan aylana radiusi $r$?', answer: '2', hints: ['$r = \\dfrac{a+b-c}{2}$.', 'Yoki $r = S/p$, bunda $p = 12$.'], done: 'Javob: r = 2.', traps: [{ value: '5', message: 'Bu tashqi chizilgan aylana radiusi.' }], reveal: { functions: [{ expr: '2+sqrt(4-(x-2)^2)', color: 'cyan', label: 'r = 2' }, { expr: '2-sqrt(4-(x-2)^2)', color: 'cyan' }] } },
    ],
  },
  {
    id: 'area', topic: 'Integral/Hosila', title: 'Egri chiziqli yuza', drill: 'integral',
    statement: '$y = 4 - x^2$ parabola va $Ox$ o\'qi bilan chegaralangan figura yuzini toping.',
    condition: '4 - x^2 = 0',
    graph: { view: [-5, 5, -2, 6], functions: [{ expr: '4-x^2', label: 'y = 4−x²', color: 'amber' }] },
    steps: [
      { ask: 'Yuqori integrallash chegarasi $b$ ni toping.', answer: '2', hints: ['$4 - x^2 = 0$.'], done: 'Chegaralar: −2 va 2.', reveal: { points: [{ x: -2, y: 0, label: '−2' }, { x: 2, y: 0, label: '2' }] } },
      { ask: 'Boshlang\'ich funksiya $F(x) = 4x - \\dfrac{x^3}{3}$. $F(2)$ ni hisoblang.', answer: '16/3', hints: ['$8 - \\dfrac{8}{3}$.'], done: 'F(2) = 16/3.' },
      { ask: '$S = F(2) - F(-2)$ nechaga teng?', answer: '32/3', hints: ['$F$ toq funksiya: $F(-2) = -F(2)$.'], done: 'Javob: 32/3.', traps: [{ value: '0', message: '$F(-2)$ manfiy: ayirishda ishora almashadi.' }], reveal: { shade: { expr: '4-x^2', from: -2, to: 2 } } },
    ],
  },
  {
    id: 'derivative', topic: 'Integral/Hosila', title: 'Ekstremum', drill: 'derivative',
    statement: '$f(x) = x^3 - 3x + 1$ funksiyaning lokal maksimum qiymatini toping.',
    condition: '3x^2 - 3 = 0',
    graph: { view: [-4, 4, -4, 6], functions: [{ expr: 'x^3-3x+1', label: 'f(x)', color: 'amber' }] },
    steps: [
      { ask: '$f\'(2)$ nechaga teng?', answer: '9', hints: ['$f\'(x) = 3x^2 - 3$.'], done: "f'(x) = 3x² − 3.", reveal: { functions: [{ expr: '3x^2-3', label: "f'(x)", color: 'cyan' }] } },
      { ask: 'Maksimum nuqtasi $x$ ni toping.', answer: '-1', hints: ['$f\'(x)=0$: $x = \\pm 1$.', "Hosila ishorasi $+$ dan $-$ ga o'tadigan nuqta."], done: 'x = −1.', traps: [{ value: '1', message: 'x = 1 minimum nuqtasi.' }] },
      { ask: 'Maksimum qiymat $f(x_{max})$?', answer: '3', hints: ['$(-1)^3 - 3(-1) + 1$.'], done: 'Javob: 3.', reveal: { points: [{ x: -1, y: 3, label: 'max' }] } },
    ],
  },
  {
    id: 'exp', topic: 'Algebra', title: 'Ko\'rsatkichli tenglama', drill: 'exponent',
    statement: '$4^x - 6 \\cdot 2^x + 8 = 0$ tenglama ildizlari yig\'indisini toping.',
    condition: '4^x - 6*2^x + 8 = 0',
    graph: { view: [-2, 4, -3, 9], functions: [{ expr: '4^x-6*2^x+8', label: 'y = 4ˣ−6·2ˣ+8', color: 'amber' }] },
    steps: [
      { ask: '$t = 2^x$ bo\'lsa, $t$ ning katta qiymati?', answer: '4', hints: ['$t^2 - 6t + 8 = 0$.'], done: 't = 2 yoki t = 4.' },
      { ask: 'Ildizlar yig\'indisi $x_1 + x_2$?', answer: '3', hints: ['$2^x = 2$ va $2^x = 4$.'], done: 'Javob: 3.', traps: [{ value: '6', message: 'Bu $t$ lar yig\'indisi, $x$ lar emas.' }], reveal: { points: [{ x: 1, y: 0, label: '1' }, { x: 2, y: 0, label: '2' }] } },
    ],
  },
];

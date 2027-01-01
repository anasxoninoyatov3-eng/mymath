export type Topic = 'Algebra' | 'Geometriya' | 'Trigonometriya' | 'Logarifm' | 'Integral/Hosila';
export const TOPICS: Topic[] = ['Algebra', 'Geometriya', 'Trigonometriya', 'Logarifm', 'Integral/Hosila'];

export interface ChoiceQuestion {
  kind: 'choice'; no: number; topic: Topic; difficulty: number; text: string;
  options: [string, string, string, string]; correct: number; hint: string; solution: string;
}
export interface OpenPart { label: string; ask: string; answer: string; show: string; difficulty: number }
export interface OpenQuestion {
  kind: 'open'; no: number; topic: Topic; text: string; parts: OpenPart[]; hint: string; solution: string;
}
export type ExamQuestion = ChoiceQuestion | OpenQuestion;

export const EXAM_MINUTES = 180;

type Row = [Topic, number, string, [string, string, string, string], number, string, string];
const A: Topic = 'Algebra', G: Topic = 'Geometriya', T: Topic = 'Trigonometriya', L: Topic = 'Logarifm', I: Topic = 'Integral/Hosila';
const m = (s: string) => `$${s}$`;
const o = (a: string, b: string, c: string, d: string): [string, string, string, string] => [m(a), m(b), m(c), m(d)];

// [topic, difficulty (logit), text, options, correct index, hint, solution]
const CHOICE: Row[] = [
  [A, -2.0, 'Hisoblang: $\\dfrac{2^{10} \\cdot 3^4}{6^4}$', o('16', '32', '64', '128'), 2, '$6^4 = 2^4 \\cdot 3^4$.', '$2^{10-4} = 2^6 = 64$.'],
  [A, -1.6, 'Soddalashtiring: $\\sqrt{50} + \\sqrt{18} - \\sqrt{8}$', o('6\\sqrt2', '8\\sqrt2', '4\\sqrt2', '10\\sqrt2'), 0, 'Har bir ildizni $k\\sqrt2$ ko\'rinishiga keltiring.', '$5\\sqrt2 + 3\\sqrt2 - 2\\sqrt2 = 6\\sqrt2$.'],
  [L, -1.5, 'Hisoblang: $\\log_3 81 + \\log_2 \\dfrac{1}{8}$', o('7', '1', '-1', '4'), 1, '$81 = 3^4$, $\\tfrac18 = 2^{-3}$.', '$4 + (-3) = 1$.'],
  [G, -1.4, 'Uchburchakning ikki burchagi $47^\\circ$ va $68^\\circ$. Uchinchi burchagini toping.', o('55^\\circ', '75^\\circ', '65^\\circ', '115^\\circ'), 2, 'Burchaklar yig\'indisi $180^\\circ$.', '$180 - 47 - 68 = 65^\\circ$.'],
  [A, -1.2, 'Tenglamani yeching: $3(x-4) = 2x + 5$', o('17', '7', '-7', '9'), 0, 'Qavsni oching.', '$3x - 12 = 2x + 5 \\Rightarrow x = 17$.'],
  [T, -1.2, 'Hisoblang: $\\sin 30^\\circ + \\cos 60^\\circ + \\text{tg}\\,45^\\circ$', o('1', '\\sqrt3', '2', '\\tfrac{3}{2}'), 2, 'Jadval qiymatlari.', '$\\tfrac12 + \\tfrac12 + 1 = 2$.'],
  [A, -1.0, 'Narx $20\\%$ oshirilib, so\'ng $20\\%$ tushirildi. Dastlabki narxga nisbatan o\'zgarish?', [ "o'zgarmadi", "$4\\%$ kamaydi", "$4\\%$ oshdi", "$2\\%$ kamaydi" ], 1, '$1{,}2 \\cdot 0{,}8$ ni hisoblang.', '$0{,}96$: $4\\%$ kamaygan.'],
  [G, -0.9, 'Tomonlari $5$, $12$, $13$ bo\'lgan uchburchak yuzi?', o('30', '60', '32{,}5', '78'), 0, '$5^2 + 12^2 = 13^2$.', 'To\'g\'ri burchakli: $S = \\tfrac{5 \\cdot 12}{2} = 30$.'],
  [A, -0.8, 'Arifmetik progressiyada $a_1 = 3$, $d = 4$. $a_{15}$ ni toping.', o('63', '55', '59', '60'), 2, '$a_n = a_1 + (n-1)d$.', '$3 + 14 \\cdot 4 = 59$.'],
  [A, -0.7, 'Tengsizlikni yeching: $x^2 - 7x + 10 < 0$', o('(2;\\,5)', '(-\\infty;2)\\cup(5;\\infty)', '[2;\\,5]', '(-5;\\,-2)'), 0, 'Ildizlar: 2 va 5.', 'Parabola shoxlari yuqoriga, manfiy qism ildizlar orasida.'],
  [I, -0.6, '$f(x) = x^4 - 2x^2 + 7$. $f\'(2)$ ni toping.', o('15', '24', '32', '28'), 1, '$f\'(x) = 4x^3 - 4x$.', '$32 - 8 = 24$.'],
  [L, -0.5, 'Tenglamani yeching: $\\log_5 (2x - 1) = 2$', o('12', '13', '5{,}5', '26'), 1, '$2x - 1 = 5^2$.', '$2x = 26$, $x = 13$.'],
  [G, -0.5, 'Radiusi $6$ bo\'lgan doiraning $60^\\circ$ li sektor yuzi?', o('6\\pi', '12\\pi', '2\\pi', '36\\pi'), 0, '$S = \\pi r^2 \\cdot \\tfrac{\\alpha}{360}$.', '$36\\pi / 6 = 6\\pi$.'],
  [T, -0.3, '$\\sin\\alpha = \\dfrac{3}{5}$, $\\alpha \\in \\left(\\dfrac{\\pi}{2}; \\pi\\right)$. $\\cos\\alpha$ ni toping.', o('\\tfrac{4}{5}', '-\\tfrac{3}{4}', '-\\tfrac{4}{5}', '\\tfrac{2}{5}'), 2, 'II chorakda kosinus manfiy.', '$\\cos\\alpha = -\\sqrt{1 - \\tfrac{9}{25}} = -\\tfrac45$.'],
  [A, -0.3, 'Agar $x + \\dfrac{1}{x} = 5$ bo\'lsa, $x^2 + \\dfrac{1}{x^2}$ ni toping.', o('25', '23', '27', '21'), 1, 'Ikkala tomonni kvadratga ko\'taring.', '$25 - 2 = 23$.'],
  [I, -0.2, 'Hisoblang: $\\displaystyle\\int_1^3 (2x + 1)\\,dx$', o('8', '12', '10', '6'), 2, '$F(x) = x^2 + x$.', '$12 - 2 = 10$.'],
  [G, -0.1, 'Kubning to\'la sirti $150$. Uning hajmi?', o('125', '100', '150', '216'), 0, '$6a^2 = 150$.', '$a = 5$, $V = 125$.'],
  [L, 0.0, 'Tengsizlikni yeching: $\\log_{1/2} (x - 1) > -2$', o('(5;\\,\\infty)', '(1;\\,5)', '(-\\infty;\\,5)', '(1;\\,3)'), 1, 'Asos birdan kichik: ishora almashadi.', '$0 < x - 1 < 4$.'],
  [A, 0.0, 'Geometrik progressiyada $b_1 = 2$, $q = 3$. Dastlabki $5$ ta had yig\'indisi?', o('162', '240', '242', '486'), 2, '$S_n = b_1\\dfrac{q^n - 1}{q - 1}$.', '$2 \\cdot 242 / 2 = 242$.'],
  [T, 0.1, '$\\sin 75^\\circ \\cdot \\cos 75^\\circ$ ni hisoblang.', o('\\tfrac14', '\\tfrac12', '\\tfrac{\\sqrt3}{4}', '\\tfrac18'), 0, '$\\sin 2\\alpha = 2\\sin\\alpha\\cos\\alpha$.', '$\\tfrac12 \\sin 150^\\circ = \\tfrac14$.'],
  [G, 0.2, '$A(1;2)$ va $B(7;10)$ nuqtalar orasidagi masofa?', o('14', '8', '10', '\\sqrt{28}'), 2, '$\\sqrt{\\Delta x^2 + \\Delta y^2}$.', '$\\sqrt{36 + 64} = 10$.'],
  [A, 0.2, '$|2x - 3| = 7$ tenglama ildizlari yig\'indisi?', o('3', '5', '7', '-2'), 0, '$2x - 3 = \\pm 7$.', '$x = 5$ va $x = -2$; yig\'indi $3$.'],
  [A, 0.3, 'Bir ish birinchi ishchiga $12$ soat, ikkinchisiga $6$ soat talab qiladi. Birgalikda necha soatda bajarishadi?', o('9', '4', '3', '18'), 1, 'Unumdorliklarni qo\'shing.', '$\\tfrac1{12} + \\tfrac16 = \\tfrac14$.'],
  [I, 0.4, '$y = x^2 - 3x$ grafigiga $x_0 = 2$ nuqtada o\'tkazilgan urinma tenglamasi?', o('y = x - 4', 'y = x + 4', 'y = -x', 'y = 2x - 6'), 0, '$y = f(x_0) + f\'(x_0)(x - x_0)$.', '$f(2) = -2$, $f\'(2) = 1$, $y = x - 4$.'],
  [L, 0.4, '$9^x - 4 \\cdot 3^x + 3 = 0$ ildizlari yig\'indisi?', o('4', '3', '1', '0'), 2, '$t = 3^x$.', '$t = 1; 3 \\Rightarrow x = 0; 1$.'],
  [G, 0.5, 'Rombning diagonallari $10$ va $24$. Perimetrini toping.', o('68', '52', '34', '48'), 1, 'Diagonallar perpendikulyar va teng ikkiga bo\'linadi.', 'Tomon $\\sqrt{25 + 144} = 13$, $P = 52$.'],
  [T, 0.6, '$\\cos 2x = 1$ tenglamaning $[0;\\,2\\pi]$ dagi ildizlari soni?', o('1', '2', '3', '4'), 2, '$2x = 2\\pi k$.', '$x = 0, \\pi, 2\\pi$.'],
  [A, 0.6, '$5$ o\'quvchidan $2$ kishilik jamoani necha usulda tanlash mumkin?', o('10', '20', '25', '7'), 0, '$C_5^2$.', '$\\dfrac{5 \\cdot 4}{2} = 10$.'],
  [I, 0.7, '$f(x) = x^3 - 12x$ funksiyaning kamayish oralig\'i?', o('(-\\infty;-2)', '(-2;\\,2)', '(2;\\,\\infty)', '(0;\\,12)'), 1, '$f\'(x) < 0$.', '$3x^2 - 12 < 0$.'],
  [G, 0.8, 'Konus asosining radiusi $3$, yasovchisi $5$. Hajmi?', o('15\\pi', '36\\pi', '12\\pi', '45\\pi'), 2, '$h = \\sqrt{l^2 - r^2}$.', '$h = 4$, $V = \\tfrac13 \\pi \\cdot 9 \\cdot 4 = 12\\pi$.'],
  [L, 0.9, 'Agar $\\lg 2 = a$, $\\lg 3 = b$ bo\'lsa, $\\lg 72$ ni ifodalang.', o('3a + 2b', '2a + 3b', '6ab', 'a^3 + b^2'), 0, '$72 = 8 \\cdot 9$.', '$\\lg 2^3 + \\lg 3^2 = 3a + 2b$.'],
  [A, 1.0, 'Tenglamani yeching: $\\sqrt{x + 7} = x + 1$', o('-3', '2', '3', '-3;\\ 2'), 1, '$x + 1 \\ge 0$ shartini unutmang.', '$x^2 + x - 6 = 0$, faqat $x = 2$ mos.'],
  [G, 1.1, '$\\vec a(2;\\,-1)$, $\\vec b(3;\\,k)$ perpendikulyar bo\'lsa, $k = ?$', o('-6', '1{,}5', '6', '-1{,}5'), 2, 'Skalyar ko\'paytma nolga teng.', '$6 - k = 0$.'],
  [T, 1.2, '$y = 3\\sin x + 4\\cos x$ funksiyaning eng katta qiymati?', o('5', '7', '4', '12'), 0, '$\\sqrt{a^2 + b^2}$.', '$\\sqrt{9 + 16} = 5$.'],
  [I, 1.4, '$y = x^2$ va $y = 2x$ chiziqlar bilan chegaralangan yuza?', o('\\tfrac{8}{3}', '\\tfrac{4}{3}', '4', '\\tfrac{2}{3}'), 1, 'Kesishish: $x = 0$ va $x = 2$.', '$\\int_0^2 (2x - x^2)dx = 4 - \\tfrac83 = \\tfrac43$.'],
];

type OpenRow = [Topic, string, string, string, [string, string, string, number], [string, string, string, number]];
// [topic, text, hint, solution, [ask, answer, shown, difficulty] x2]
const OPEN: OpenRow[] = [
  [A, '$x^2 - 8x + q = 0$ tenglama ildizlaridan biri $3$ ga teng.', 'Viyet teoremasi.', 'Ikkinchi ildiz $8 - 3 = 5$, $q = 15$.',
    ['Ikkinchi ildizni toping.', '5', '5', -0.4], ['$q$ ni toping.', '15', '15', 0.0]],
  [G, 'To\'g\'ri burchakli uchburchakda katetlar $9$ va $12$.', 'Avval gipotenuzani toping.', '$c = 15$; $h = \\dfrac{9 \\cdot 12}{15} = 7{,}2$.',
    ['Tashqi chizilgan aylana radiusi?', '15/2', '\\tfrac{15}{2}', 0.1], ['Gipotenuzaga tushirilgan balandlik?', '36/5', '7{,}2', 0.7]],
  [L, '$f(x) = \\log_3 (x^2 - 6x + 18)$ funksiya berilgan.', 'Kvadrat uchhadning eng kichik qiymatini toping.', '$x^2 - 6x + 18 = (x-3)^2 + 9$.',
    ['Funksiya eng kichik qiymatga erishadigan $x$?', '3', '3', 0.2], ['Funksiyaning eng kichik qiymati?', '2', '2', 0.6]],
  [T, '$\\text{tg}\\,\\alpha = 2$ berilgan.', 'Surat va maxrajni $\\cos\\alpha$ ga bo\'ling.', '$\\dfrac{2+1}{2-1} = 3$; $\\sin 2\\alpha = \\dfrac{4}{5}$.',
    ['$\\dfrac{\\sin\\alpha + \\cos\\alpha}{\\sin\\alpha - \\cos\\alpha}$ ni toping.', '3', '3', 0.4], ['$\\sin 2\\alpha$ ni toping.', '4/5', '\\tfrac45', 0.9]],
  [I, '$f(x) = x^3 - 6x^2 + 9x + 2$ funksiya $[0;\\,4]$ kesmada qaralmoqda.', 'Kritik nuqtalar va chetlarni tekshiring.', '$f(0)=2,\\ f(1)=6,\\ f(3)=2,\\ f(4)=6$.',
    ['Eng katta qiymati?', '6', '6', 0.5], ['Eng kichik qiymati?', '2', '2', 0.7]],
  [A, 'Ikki sonning yig\'indisi $20$, kvadratlari yig\'indisi $208$.', '$(a+b)^2 = a^2 + b^2 + 2ab$.', '$ab = 96$; sonlar $8$ va $12$.',
    ['Sonlar ko\'paytmasi?', '96', '96', 0.4], ['Katta sonni toping.', '12', '12', 0.8]],
  [G, 'Muntazam to\'rtburchakli piramida asosining tomoni $6$, balandligi $4$.', 'Apofema: $\\sqrt{h^2 + (a/2)^2}$.', '$V = 48$; apofema $5$, $S_{yon} = 60$.',
    ['Hajmini toping.', '48', '48', 0.5], ['Yon sirt yuzini toping.', '60', '60', 1.2]],
  [T, '$2\\cos x - 1 = 0$ tenglama $[0;\\,2\\pi]$ da yechilmoqda.', '$\\cos x = \\tfrac12$.', '$x = \\dfrac{\\pi}{3}$ va $\\dfrac{5\\pi}{3}$.',
    ['Kichik ildizni yozing.', 'pi/3', '\\tfrac{\\pi}{3}', 0.6], ['Ildizlar yig\'indisini yozing.', '2pi', '2\\pi', 1.0]],
  [L, '$\\log_2 x \\cdot \\log_2 (4x) = 8$ tenglama berilgan.', '$t = \\log_2 x$.', '$t(t+2) = 8$: $t = 2$ yoki $t = -4$.',
    ['Katta ildizni toping.', '4', '4', 1.0], ['Ildizlar ko\'paytmasini toping.', '1/4', '\\tfrac14', 1.6]],
  [I, '$y = 6x - x^2$ parabola va $Ox$ o\'qi berilgan.', 'Nollar: $0$ va $6$.', '$S = \\int_0^6 (6x - x^2)dx = 36$; uchi $y(3) = 9$.',
    ['Funksiyaning eng katta qiymati?', '9', '9', 0.3], ['Chegaralangan figura yuzi?', '36', '36', 1.4]],
];

export const EXAM_QUESTIONS: ExamQuestion[] = [
  ...CHOICE.map(([topic, difficulty, text, options, correct, hint, solution], i): ChoiceQuestion => {
    // rotate the options by a fixed pattern so the key is spread evenly over A-D
    const shift = [1, 3, 0, 2, 3, 2, 1, 0][i % 8];
    const rotated = options.map((_, k) => options[(k - shift + 4) % 4]) as ChoiceQuestion['options'];
    return { kind: 'choice', no: i + 1, topic, difficulty, text, options: rotated, correct: (correct + shift) % 4, hint, solution };
  }),
  ...OPEN.map(([topic, text, hint, solution, ...parts], i): OpenQuestion => ({
    kind: 'open', no: CHOICE.length + i + 1, topic, text, hint, solution,
    parts: parts.map(([ask, answer, show, difficulty], k) => ({ label: k ? 'b' : 'a', ask, answer, show, difficulty })),
  })),
];

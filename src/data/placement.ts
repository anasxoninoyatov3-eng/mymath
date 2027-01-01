import type { StudentGroup } from '@/types';

/** Separate from the exam bank, so the placement test does not give exam answers away. */
export const PLACEMENT: { text: string; options: string[]; correct: number }[] = [
  // easy
  { text: '$3x - 7 = 11$ bo\'lsa, $x$ ni toping.', options: ['$4$', '$6$', '$8$', '$18$'], correct: 1 },
  { text: '$80$ ning $25\\%$ i nechaga teng?', options: ['$20$', '$25$', '$32$', '$55$'], correct: 0 },
  { text: 'Katetlari $6$ va $8$ bo\'lgan uchburchakning gipotenuzasi nechaga teng?', options: ['$14$', '$12$', '$10$', '$7$'], correct: 2 },
  // medium
  { text: '$x^2 - 7x + 12 = 0$ tenglamaning katta ildizini toping.', options: ['$3$', '$7$', '$12$', '$4$'], correct: 3 },
  { text: '$\\log_3 81$ nechaga teng?', options: ['$3$', '$4$', '$9$', '$27$'], correct: 1 },
  { text: '$\\sin 30^\\circ + \\cos 60^\\circ$ nechaga teng?', options: ['$\\dfrac{1}{2}$', '$\\sqrt{3}$', '$1$', '$0$'], correct: 2 },
  // hard
  { text: '$f(x) = x^3 - 3x$ bo\'lsa, $f\'(2)$ ni toping.', options: ['$9$', '$2$', '$12$', '$6$'], correct: 0 },
  { text: '$\\int_0^2 3x^2\\,dx$ ni hisoblang.', options: ['$12$', '$4$', '$6$', '$8$'], correct: 3 },
  { text: '$9^x - 4 \\cdot 3^x + 3 = 0$ tenglama ildizlarining yig\'indisini toping.', options: ['$4$', '$1$', '$3$', '$0$'], correct: 1 },
];

/** 0-3 right answers, 4-6, 7-9. */
export const groupFor = (right: number): StudentGroup => (right >= 7 ? 'yuqori' : right >= 4 ? 'orta' : 'boshlangich');

export const GROUPS: Record<StudentGroup, { name: string; about: string; order: number[] }> = {
  boshlangich: { name: 'Boshlang\'ich guruh', about: 'Asoslardan boshlaymiz.', order: [1, 2, 3] },
  orta: { name: 'O\'rta guruh', about: 'O\'rtacha masalalardan boshlaymiz.', order: [2, 3, 1] },
  yuqori: { name: 'Yuqori guruh', about: 'Murakkab masalalardan boshlaymiz.', order: [3, 2, 1] },
};

/** How hard each practice problem is: 1 easy, 3 hard. */
export const PROBLEM_LEVEL: Record<string, number> = {
  quad: 1, vertex: 1, triangle: 1, log: 2, exp: 2, trig: 2, derivative: 3, area: 3,
};

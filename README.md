# MyMath

Uzbekistan National Certificate (Milliy Sertifikat) mathematics preparation. React, TypeScript, Vite, Tailwind, Three.js, KaTeX.

```
npm install
npm run dev
```

## Structure

| Path | Purpose |
| --- | --- |
| `src/index.css` | Design tokens and shared classes (`.card`, `.btn`, `.field`, `.chip`) |
| `src/pages/HomePage.tsx`, `src/showcase/` | Full-screen home slides and their 3D toys |
| `src/components/InteractivePracticeBoard.tsx` | Step-by-step practice with graphing board |
| `src/components/tutor/` | Step solver, voice, visual and mistake-analyzer modes |
| `src/components/exam/` | Fullscreen exam engine, answer sheet, calculator, scratchpad, results |
| `src/components/MathKeypad.tsx` | LaTeX keypad |
| `src/data/` | Practice problems and the 45-task mock exam (`EXAM_MINUTES` sets the duration) |
| `src/lib/` | Math parser, solution checker, scoring, voice and AI clients |
| `api/` | Server functions; provider keys live only here (see `.env.example`) |

## Limits

- Practice hints, mistake checking and grading are deterministic and work without any AI key. AI replies are an optional extra through `api/generateContent`.
- Anti-cheat runs in the browser and the answer key ships with the app, so it is suitable for self-practice, not for proctored assessment.
- The Rasch score uses assumed item difficulties. It is an estimate, not the official result.

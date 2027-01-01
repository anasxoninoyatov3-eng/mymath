import { useEffect, useRef } from 'react';
import { loudness, speechLevel } from '@/lib/voice';

export type VoiceMode = 'idle' | 'listening' | 'thinking' | 'speaking';

const RGB: Record<VoiceMode, [string, string]> = {
  idle: ['147,197,253', '110,231,183'],
  listening: ['16,185,129', '52,211,153'],
  thinking: ['249,115,22', '251,191,36'],
  speaking: ['37,99,235', '96,165,250'],
};
const SIZE = 440;

/** A soft sphere wrapped in sound waves that follow the microphone or the tutor's voice. */
export function VoiceOrb({ mode, mic }: { mode: VoiceMode; mic: React.RefObject<AnalyserNode | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const [main, light] = RGB[mode];
    const c = SIZE / 2;
    let frame = 0, level = 0;
    const draw = (now: number) => {
      const t = still ? 0 : now / 1000;
      const target = mode === 'listening' && mic.current ? loudness(mic.current)
        : mode === 'speaking' ? speechLevel() ?? 0.2 + 0.45 * Math.abs(Math.sin(t * 8) * Math.sin(t * 2.6))
        : mode === 'thinking' ? 0.18 + 0.08 * Math.sin(t * 5)
        : 0.05;
      level += (target - level) * 0.2;
      ctx.clearRect(0, 0, SIZE, SIZE);

      for (let wave = 0; wave < 3; wave++) {
        ctx.beginPath();
        for (let i = 0; i <= 90; i++) {
          const a = (i / 90) * Math.PI * 2;
          const r = 128 + wave * 20 + level * (30 + wave * 14)
            + (4 + level * 26) * Math.sin(a * (3 + wave) + t * (1.6 + wave * 0.7)) * Math.cos(a * 2 - t);
          ctx.lineTo(c + r * Math.cos(a), c + r * Math.sin(a));
        }
        ctx.closePath();
        ctx.fillStyle = `rgba(${wave % 2 ? light : main},${0.13 - wave * 0.03})`;
        ctx.fill();
      }

      const radius = 108 + level * 18;
      const ball = ctx.createRadialGradient(c - radius * 0.35, c - radius * 0.45, radius * 0.1, c, c, radius);
      ball.addColorStop(0, '#ffffff');
      ball.addColorStop(0.45, `rgb(${light})`);
      ball.addColorStop(1, `rgb(${main})`);
      ctx.beginPath();
      ctx.arc(c, c, radius, 0, Math.PI * 2);
      ctx.fillStyle = ball;
      ctx.fill();

      // equaliser bars inside the sphere
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      for (let i = -3; i <= 3; i++) {
        const h = 12 + level * 96 * (1 - Math.abs(i) / 5) * (0.55 + 0.45 * Math.abs(Math.sin(t * 6 + i * 1.3)));
        ctx.beginPath();
        ctx.roundRect(c + i * 20 - 5, c - h / 2, 10, h, 5);
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [mode, mic]);

  return <canvas ref={canvas} width={SIZE} height={SIZE} className="mx-auto h-48 w-48" aria-hidden />;
}

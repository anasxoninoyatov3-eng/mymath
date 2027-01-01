import { useEffect, useRef } from 'react';
import { loudness, speechLevel } from '@/lib/voice';

export type VoiceMode = 'idle' | 'listening' | 'thinking' | 'speaking';

/**
 * The voice tutor's face, drawn like a drafting instrument: a dial that reacts to the microphone,
 * eyes that blink and look up while thinking, and a mouth that follows the loudness of the voice.
 * One animation loop writes SVG attributes directly, so React does not re-render every frame.
 */
export function TutorFace({ mode, mic }: { mode: VoiceMode; mic: React.RefObject<AnalyserNode | null> }) {
  const root = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const part = (name: string) => root.current!.querySelectorAll<SVGElement>(`[data-part="${name}"]`);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0, open = 0, ring = 0;
    const draw = (t: number) => {
      const voice = mode === 'speaking'
        ? speechLevel() ?? 0.2 + 0.5 * Math.abs(Math.sin(t / 110) * Math.sin(t / 370))
        : 0;
      const heard = mode === 'listening' && mic.current ? loudness(mic.current) : 0;
      open += (voice - open) * 0.35;
      ring += (heard - ring) * 0.25;
      const blink = !still && t % 3600 < 130 ? 0.12 : 1;
      const lookX = mode === 'thinking' ? 5 * Math.cos(t / 420) : 0;
      const lookY = mode === 'thinking' ? -5 : 0;
      part('eye').forEach((el) => {
        el.setAttribute('ry', String(11 * blink));
        el.setAttribute('transform', `translate(${lookX} ${lookY})`);
      });
      part('mouth')[0].setAttribute('d', open < 0.04
        ? 'M78 132 Q100 146 122 132'
        : `M78 132 Q100 ${132 - open * 12} 122 132 Q100 ${138 + open * 38} 78 132 Z`);
      part('halo')[0].setAttribute('r', String(84 + ring * 14));
      part('halo')[0].setAttribute('opacity', String(mode === 'listening' ? 0.35 + ring * 0.65 : 0));
      part('dial')[0].setAttribute('transform', `rotate(${still ? 0 : (t / (mode === 'thinking' ? 14 : 130)) % 360} 100 100)`);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [mode, mic]);

  const tone = mode === 'listening' ? 'var(--color-cyan)' : 'var(--color-amber)';
  return (
    <svg ref={root} viewBox="0 0 200 200" className="mx-auto h-44 w-44" aria-hidden>
      <circle data-part="halo" cx="100" cy="100" r="84" fill="none" stroke="var(--color-cyan)" strokeWidth="2" opacity="0" />
      <g data-part="dial">
        <circle cx="100" cy="100" r="78" fill="none" stroke={tone} strokeWidth="6" strokeDasharray="1.5 10.75" />
      </g>
      <circle cx="100" cy="100" r="66" fill="var(--color-raised)" stroke={tone} strokeWidth="2" />
      <ellipse data-part="eye" cx="76" cy="88" rx="8" ry="11" fill="var(--color-ivory)" />
      <ellipse data-part="eye" cx="124" cy="88" rx="8" ry="11" fill="var(--color-ivory)" />
      <path data-part="mouth" d="M78 132 Q100 146 122 132" fill={tone} fillOpacity="0.35" stroke={tone} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

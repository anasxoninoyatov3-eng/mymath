/** Pi, the study buddy: a yellow ball that blinks. */
export const Mascot = ({ className = 'h-32 w-32' }: { className?: string }) => (
  <svg viewBox="0 0 120 120" className={className} aria-hidden>
    <ellipse cx="60" cy="112" rx="32" ry="6" fill="#151b33" opacity="0.12" />
    <circle cx="60" cy="62" r="46" fill="#f0a500" />
    <circle cx="60" cy="58" r="46" fill="#ffd23d" />
    <ellipse cx="40" cy="34" rx="12" ry="7" fill="#fff" opacity="0.55" transform="rotate(-35 40 34)" />
    <g className="blink" fill="#151b33">
      <ellipse cx="44" cy="54" rx="6" ry="9" />
      <ellipse cx="76" cy="54" rx="6" ry="9" />
    </g>
    <circle cx="46" cy="50" r="2.2" fill="#fff" />
    <circle cx="78" cy="50" r="2.2" fill="#fff" />
    <path d="M44 74q16 15 32 0" fill="none" stroke="#151b33" strokeWidth="5" strokeLinecap="round" />
    <text x="60" y="30" textAnchor="middle" fontSize="20" fontWeight="800" fill="#c02a22" fontFamily="Georgia, serif">π</text>
  </svg>
);

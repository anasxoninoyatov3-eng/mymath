/** A chunky red key with a gold dot. */
export const LogoMark = ({ className = 'h-9 w-9' }: { className?: string }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden>
    <rect x="3" y="6" width="34" height="33" rx="9" fill="#7f1d19" />
    <rect x="3" y="2" width="34" height="33" rx="9" fill="#c02a22" />
    <path d="M10 27V11h4.2l5.8 8 5.8-8H30v16h-4.6v-8.6L20 25.4l-5.4-7V27z" fill="#fff4dc" />
    <circle cx="33" cy="6" r="3.6" fill="#ffc23d" />
  </svg>
);

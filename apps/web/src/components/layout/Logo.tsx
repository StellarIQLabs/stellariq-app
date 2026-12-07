/** Receipt-shaped mark with a heart: every gift leaves a receipt. */
export function LogoMark({
  className = 'h-8 w-8',
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M7 3h18a2 2 0 0 1 2 2v23l-3-2-3 2-3-2-3 2-3-2-3 2-3-2V5a2 2 0 0 1 2-2Z"
        fill={inverted ? '#ffffff' : '#0b1620'}
      />
      <path
        d="M16 20.5s-5-3-5-6.6A2.8 2.8 0 0 1 16 12a2.8 2.8 0 0 1 5 1.9c0 3.6-5 6.6-5 6.6Z"
        fill="#f2b441"
      />
      <path
        d="M11 8h10"
        stroke={inverted ? '#9aa6ae' : '#5a6872'}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

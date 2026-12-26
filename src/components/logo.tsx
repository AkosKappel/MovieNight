/** A film frame with the moon in it, in the colour of the text beside it. */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      fill="currentColor"
      className={`shrink-0 ${className}`}
    >
      {[4, 16, 28].map((y) => (
        <g key={y}>
          <rect x="1" y={y} width="4.5" height="8" rx="2" />
          <rect x="34.5" y={y} width="4.5" height="8" rx="2" />
        </g>
      ))}
      <path d="M22.6 6.6A13.6 13.6 0 1 0 33 25.4 11.9 11.9 0 0 1 22.6 6.6Z" />
    </svg>
  )
}

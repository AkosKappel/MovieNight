const shapes = {
  bookmark: <path d="M5 2.5h10v15l-5-4-5 4z" />,
  bookmarked: <path d="M5 2.5h10v15l-5-4-5 4z" fill="currentColor" />,
  check: <path d="m3 10.5 5 5 9-11" />,
  plus: <path d="M10 3.5v13M3.5 10h13" />,
  close: <path d="m4.5 4.5 11 11m0-11-11 11" />,
  search: <path d="M14.5 8.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0ZM13 13l5 5" />,
  film: <path d="M2.5 4h15v12h-15zM6.5 4v12M13.5 4v12M2.5 10h4M13.5 10h4" />,
  tv: <path d="M2.5 6h15v10.5h-15zM6.5 2 10 6l3.5-4" />,
  moon: <path d="M16.5 12.5a7.5 7.5 0 0 1-9-9 7.5 7.5 0 1 0 9 9Z" />,
  library: <path d="M3 3v14M7.5 3v14M12 3.5l4.5 13.3" />,
  up: <path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" />,
  down: <path d="M10 4v12M4.5 10.5 10 16l5.5-5.5" />,
}
export type IconName = keyof typeof shapes

/** Drawn in the colour of the text beside it, which says what it means. */
export function Icon({
  name,
  className = 'size-5',
}: {
  name: IconName
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 fill-none stroke-current ${className}`}
    >
      {shapes[name]}
    </svg>
  )
}

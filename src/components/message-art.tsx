import type { ReactNode } from 'react'

import type { Palette } from '@/lib/palette'

/** The posters of pages that have nothing to show, each with the colours of its page. */

function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="relative aspect-4/3 w-full overflow-hidden rounded-panel bg-film-deep text-film sm:max-md:aspect-video md:aspect-2/3 md:h-[min(68vh,40rem)] md:w-auto"
    >
      {children}
    </div>
  )
}

const fill = 'absolute inset-0 size-full'

/** The countdown before a film, stuck on a number that never belongs there. */
export function Countdown({ number }: { number: string }) {
  return (
    <Frame>
      <div className="countdown absolute inset-0" />
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className={fill}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <path d="M-200 100h600M100-200v600" />
        <circle cx="100" cy="100" r="74" />
        <circle cx="100" cy="100" r="86" />
      </svg>
      <p className="absolute inset-0 grid place-items-center text-[clamp(5rem,13vw,8.5rem)] leading-none font-bold tracking-[-0.07em] text-white">
        {number}
      </p>
    </Frame>
  )
}

/** A film that stopped in front of the lamp and burned through. */
export function Burn() {
  return (
    <Frame>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 300"
        preserveAspectRatio="xMidYMid slice"
        className={fill}
      >
        <filter id="burn" x="-40%" y="-40%" width="180%" height="180%">
          <feTurbulence baseFrequency="0.022" numOctaves="3" seed="11" />
          <feDisplacementMap in="SourceGraphic" scale="58" />
        </filter>
        <path d="M0 0h200v300H0z" fill="currentColor" opacity=".32" />
        <path d="M0 96h200M0 204h200" stroke="#000" strokeWidth="7" />
        <g fill="#000">
          {Array.from({ length: 11 }, (_, i) => i * 28 + 3).map((y) => (
            <path key={y} d={`M8 ${y}h13v16H8zM179 ${y}h13v16h-13z`} />
          ))}
        </g>
        <g filter="url(#burn)">
          <g className="burn">
            <circle cx="108" cy="150" r="92" fill="#1c0703" />
            <circle cx="108" cy="150" r="78" fill="#7a1f06" />
            <circle cx="108" cy="150" r="70" fill="#f2660f" />
            <circle cx="108" cy="150" r="61" fill="#ffc857" />
            <circle cx="108" cy="150" r="52" fill="#fff6e3" />
          </g>
        </g>
      </svg>
    </Frame>
  )
}

const bars = [
  '#ecebe6',
  '#e2c32b',
  '#35b6c4',
  '#3fa34a',
  '#b43fae',
  '#c93a35',
  '#2f45c5',
]

/** The test card of a channel that is not on the air. */
export function TestCard() {
  return (
    <Frame>
      <svg
        aria-hidden="true"
        viewBox="0 0 210 300"
        preserveAspectRatio="none"
        className={fill}
      >
        <filter id="noise">
          <feTurbulence baseFrequency="0.7" numOctaves="2" />
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  3 0 0 0 -1.4" />
        </filter>
        {bars.map((colour, i) => (
          <g key={colour}>
            <path d={`M${i * 30} 0h30.5v205h-30.5z`} fill={colour} />
            <path
              d={`M${i * 30} 205h30.5v26h-30.5z`}
              fill={i % 2 ? '#0b0d1c' : bars[6 - i]}
            />
          </g>
        ))}
        <path d="M0 231h210v69H0z" fill="#0b0d1c" />
        <path d="M0 231h210v69H0z" filter="url(#noise)" opacity=".5" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className={fill}
        fill="none"
        stroke="#0b0d1c"
        strokeWidth="9"
        strokeLinecap="round"
      >
        <circle cx="100" cy="100" r="60" fill="#ecebe6" stroke="none" />
        <path d="M66 92a50 50 0 0 1 68 0M80 107a30 30 0 0 1 40 0" />
        <circle cx="100" cy="123" r="3" fill="#0b0d1c" />
        <path d="m68 66 64 68" stroke="#ecebe6" strokeWidth="20" />
        <path d="m68 66 64 68" />
      </svg>
    </Frame>
  )
}

/** The curtain after the show. */
export function Curtain() {
  const half = (
    <g className="curtain">
      {[0, 25, 50, 75].map((x) => (
        <path key={x} d={`M${x} 0h25.5v286q-13 10-25.5 0z`} fill="url(#fold)" />
      ))}
    </g>
  )
  return (
    <Frame>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 300"
        preserveAspectRatio="xMidYMid slice"
        className={fill}
      >
        <linearGradient id="fold">
          <stop stopColor="#4d0f22" />
          <stop offset=".45" stopColor="#c03a5c" />
          <stop offset="1" stopColor="#4d0f22" />
        </linearGradient>
        <ellipse cx="100" cy="292" rx="92" ry="9" fill="#ffd9a0" opacity=".5" />
        {half}
        <g transform="translate(200) scale(-1 1)">{half}</g>
        {[0, 50, 100, 150].map((x) => (
          <path
            key={x}
            d={`M${x} 0h50v26q-25 46-50 0z`}
            fill="#8d2442"
            stroke="#4d0f22"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    </Frame>
  )
}

export const messageColours = {
  countdown: { film: '#f6b93b', ink: '#2a1a05', deep: '#221503' },
  burn: { film: '#bf3417', ink: '#fff3ec', deep: '#2b0d07' },
  testCard: { film: '#2148c7', ink: '#eef2ff', deep: '#0b1440' },
  curtain: { film: '#8d2442', ink: '#ffeaf0', deep: '#27070f' },
} satisfies Record<string, Palette>

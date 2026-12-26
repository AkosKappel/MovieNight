import type { ReactNode } from 'react'

import type { Festival } from '@/lib/festival'
import type { Palette } from '@/lib/palette'

export const festivalColours: Record<Festival, Palette> = {
  christmas: { film: '#0e5a45', ink: '#fdf3dc', deep: '#06281f' },
  newyear: { film: '#222f7c', ink: '#fff3d0', deep: '#0c1238' },
  valentine: { film: '#bd2148', ink: '#fff0f2', deep: '#3a0717' },
  easter: { film: '#f4c93f', ink: '#33240a', deep: '#33240a' },
  halloween: { film: '#ea7d24', ink: '#210e02', deep: '#291104' },
}

/** One small sign for each, 12 units wide around the middle: in the logo and in the air. */
const signs: Record<Festival, string> = {
  christmas: 'M0-6.5 3.6-1.6H2L5.6 3.8H1.3V6.2h-2.6V3.8h-4.3L-2-1.6h-1.6z',
  newyear:
    'M0-6.4 1.2-1.9 4.5-4.5 1.9-1.2 6.4 0 1.9 1.2 4.5 4.5 1.2 1.9 0 6.4-1.2 1.9-4.5 4.5-1.9 1.2-6.4 0-1.9-1.2-4.5-4.5-1.2-1.9z',
  valentine:
    'M0 5.8C-7.6.8-6.2-5-2.9-5-1.3-5-.3-3.9 0-3 .3-3.9 1.3-5 2.9-5 6.2-5 7.6.8 0 5.8z',
  easter: 'M0-6.2c2.8 0 5 4.4 5 7.3a5 5 0 0 1-10 0c0-2.9 2.2-7.3 5-7.3z',
  halloween:
    'M0-1.2 1-3.2l.9 1.8C3-3 4.8-3.6 6.8-3.4 5.8-1.9 5.8-.2 6 1.4 4.7.6 3.5.8 2.7 2 1.7 1.4.6 2 0 3.6-.6 2-1.7 1.4-2.7 2-3.5.8-4.7.6-6 1.4-5.8-.2-5.8-1.9-6.8-3.4-4.8-3.6-3-3-1.9-1.4L-1-3.2z',
}
export const FestivalSign = ({ festival }: { festival: Festival }) => (
  <path d={signs[festival]} fill="currentColor" />
)

/** Falls through the panel, each piece in its own time. Without motion it hangs there. */
export function Drift({ festival }: { festival: Festival }) {
  return (
    <div
      aria-hidden="true"
      // Stands still while it is off the screen.
      className="absolute inset-0 overflow-hidden [content-visibility:auto]"
    >
      {Array.from({ length: 14 }, (_, i) => (
        <svg
          // biome-ignore lint/suspicious/noArrayIndexKey: always the same pieces
          key={i}
          aria-hidden="true"
          viewBox="-7 -7 14 14"
          className="drift absolute opacity-25"
          style={{
            left: `${(i * 37 + 5) % 100}%`,
            top: `${(i * 53 + 11) % 100}%`,
            width: `${0.7 + ((i * 7) % 5) * 0.22}rem`,
            animationDuration: `${13 + ((i * 5) % 9)}s`,
            animationDelay: `${-((i * 11) % 23)}s`,
          }}
        >
          {festival === 'christmas' ? (
            <circle r="4" fill="currentColor" />
          ) : (
            <FestivalSign festival={festival} />
          )}
        </svg>
      ))}
    </div>
  )
}

const Tree = ({
  x,
  y,
  size,
  fill,
}: Record<'x' | 'y' | 'size', number> & { fill: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path d="M-4 0h8v14h-8z" fill="#3b2417" />
    <path
      d="m0-78 20 30H10l18 26H15L34 2h-68l19-24h-13l18-26h-10z"
      fill={fill}
    />
  </g>
)

const Burst = ({
  x,
  y,
  size,
  fill,
}: Record<'x' | 'y' | 'size', number> & { fill: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <g className="burst" stroke={fill} strokeWidth="4" strokeLinecap="round">
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((angle) => (
        <path
          key={angle}
          d={`M0 ${-size * 0.4}V${-size}`}
          transform={`rotate(${angle})`}
        />
      ))}
    </g>
  </g>
)

const Seat = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`} fill="#5d0d26">
    <path d="M0 300v-88q0-26 26-26h58q26 0 26 26v88z" />
    <path
      d="M-12 300v-46q0-10 10-10t10 10v46zM102 300v-46q0-10 10-10t10 10v46z"
      fill="#3a0717"
    />
  </g>
)

const Egg = ({
  x,
  y,
  size,
  fill,
  band,
}: Record<'x' | 'y' | 'size', number> & Record<'fill' | 'band', string>) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <path
      d="M0-60c24 0 42 38 42 66a42 42 0 0 1-84 0c0-28 18-66 42-66z"
      fill={fill}
    />
    <path
      d="m-40-4 13.3-13 13.3 13L0-17 13.3-4l13.3-13L40-4M-41 18l13.700-11 13.600 11L0 7l13.700 11L27.300 7 41 18"
      fill="none"
      stroke={band}
      strokeWidth="6"
    />
  </g>
)

/** Drawn like the pages without content: flat, with one source of light. */
const scenes: Record<Festival, ReactNode> = {
  christmas: (
    <>
      <circle cx="455" cy="70" r="34" fill="#fdf3dc" />
      <path
        d="M-420 300Q-160 262 0 215q150-60 320-20t280-25v130z"
        fill="#2f8a6d"
      />
      <Tree x={90} y={218} size={1.15} fill="#0a4333" />
      <Tree x={156} y={226} size={0.8} fill="#0d4f3c" />
      <Tree x={520} y={206} size={1.35} fill="#0a4333" />
      <path d="M262 232v-66l62-46 62 46v66z" fill="#7a2f1d" />
      <path d="m248 174 76-58 76 58-9 10-67-50-67 50z" fill="#fdf3dc" />
      <path d="M352 128v-26h16v38z" fill="#5c2114" />
      <path d="M288 184h28v26h-28zM332 184h28v26h-28z" fill="#ffc94d" />
      <path d="M302 184v26M346 184v26" stroke="#7a2f1d" strokeWidth="3" />
      <path
        d="M-560 300q340 0 560-48 170-46 330-18t270-10v76z"
        fill="#fdf3dc"
      />
      <Tree x={440} y={262} size={0.95} fill="#0e5a45" />
    </>
  ),
  newyear: (
    <>
      <Burst x={150} y={95} size={70} fill="#ffcf4a" />
      <Burst x={420} y={70} size={52} fill="#ff7d9c" />
      <Burst x={520} y={140} size={38} fill="#8fd3ff" />
      <path
        d="M0 300v-70h46v-34h40v50h34v-76h54v62h30V146h12v-26l20-34 20 34v26h12v92h44v-58h60v36h36v-60h48v44h40v-30h52v36h52V300z"
        fill="#0c1238"
      />
      <circle cx="236" cy="146" r="15" fill="#fff3d0" />
      <path d="M236 146v-10M236 146l-2-9" stroke="#0c1238" strokeWidth="3" />
      <path
        d="M16 246h8v10h-8zM60 214h8v10h-8zM134 190h8v10h-8zM152 214h8v10h-8zM300 200h8v10h-8zM322 224h8v10h-8zM412 176h8v10h-8zM498 208h8v10h-8zM560 236h8v10h-8z"
        fill="#ffcf4a"
      />
    </>
  ),
  valentine: (
    <>
      <path d="M96 24h408v170H96z" fill="#fff0f2" />
      <path d="M0 300 96 194h408l96 106z" fill="#fff0f2" opacity=".16" />
      <g transform="translate(300 106) scale(10.5)" className="beat">
        <path d={signs.valentine} fill="#e8436b" />
      </g>
      <Seat x={40} />
      <Seat x={186} />
      <Seat x={304} />
      <Seat x={450} />
      <circle cx="262" cy="176" r="25" fill="#23030d" />
      <circle cx="334" cy="170" r="27" fill="#23030d" />
      <path
        d="M222 300v-54q0-34 38-34t38 34v54zM294 300v-60q0-36 42-36t42 36v60z"
        fill="#23030d"
      />
    </>
  ),
  easter: (
    <>
      <circle cx="470" cy="84" r="46" fill="#fff6d6" />
      <path
        d="M-460 300Q-150 280 0 210q160-70 330-24t270-30v144z"
        fill="#a8c94a"
      />
      <Egg x={150} y={196} size={1.35} fill="#e4573d" band="#fff6d6" />
      <Egg x={284} y={214} size={1.05} fill="#2f7fb8" band="#f4c93f" />
      <Egg x={398} y={212} size={1.2} fill="#fff6d6" band="#d6467c" />
      <path
        d="M-150 300q17-34 34 -8q17-42 34 -8q17-30 34 -8q17-40 34 -8q17-36 34 -4q17-34 34 0q17-42 34 0q17-30 34 0q17-40 34 0q17-36 34 0q17-34 34 0q17-42 34 0q17-30 34 0q17-40 34 0q17-36 34 0q17-34 34 0q17-42 34 0q17-30 34 0q17-40 34 0q17-36 34 0q17-34 34 0q17-42 34 0q17-30 34 0V300z"
        fill="#5b8c2a"
      />
    </>
  ),
  halloween: (
    <>
      <circle cx="400" cy="120" r="92" fill="#ffe0a3" />
      <path
        d="M330 216v-70h-10l30-40 30 40h-8v16h22v-62h-10l34-52 34 52h-10v44h26v-14h-8l24-34 24 34h-8V240H330z"
        fill="#3a1a07"
      />
      <path
        d="M342 156h14v18h-14zM410 112h16v22h-16zM474 156h14v18h-14zM400 172h30v34h-30z"
        fill="#ffb43b"
      />
      <path
        d="M-460 300q300 0 460-50 120-50 260-22t340-44v116z"
        fill="#291104"
      />
      <g fill="#291104">
        <path d={signs.halloween} transform="translate(230 74) scale(5)" />
        <path d={signs.halloween} transform="translate(306 40) scale(2.8)" />
        <path d={signs.halloween} transform="translate(546 60) scale(3.4)" />
      </g>
      <g transform="translate(150 240)">
        <ellipse rx="52" ry="40" fill="#f2660f" />
        <ellipse rx="26" ry="40" fill="#ff8a32" />
        <path d="M-5-38q0-16 12-20l5 8q-7 3-7 12z" fill="#3f6b22" />
        <path
          d="m-28-6 10-14 10 14zM8-6l10-14L28-6zM-30 8h60q-8 20-30 20T-30 8z"
          fill="#ffe08a"
        />
      </g>
    </>
  ),
}

export const FestivalScene = ({ festival }: { festival: Festival }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 600 300"
    preserveAspectRatio="xMidYMax slice"
    className="size-full overflow-visible"
  >
    {scenes[festival]}
  </svg>
)

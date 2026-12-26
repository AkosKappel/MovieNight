// Drawn posters and stills for invented titles, development only.

type Draw = (w: number, h: number, hue: number, second: number) => string

const range = (count: number, draw: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join('')

const scenes: Draw[] = [
  // A moon over mountains
  (w, h, a, b) =>
    `${sky(w, h, `hsl(${a} 55% 14%)`, `hsl(${b} 70% 58%)`)}
    <circle cx="${w * 0.62}" cy="${h * 0.32}" r="${h * 0.12}" fill="hsl(${b} 90% 88%)"/>
    ${range(4, (i) => `<path d="M0 ${h * (0.56 + i * 0.1)} L${w * (0.2 + i * 0.07)} ${h * (0.42 + i * 0.12)} L${w * 0.45} ${h * (0.6 + i * 0.09)} L${w * (0.72 - i * 0.05)} ${h * (0.46 + i * 0.12)} L${w} ${h * (0.62 + i * 0.09)} V${h} H0Z" fill="hsl(${a} ${50 - i * 6}% ${34 - i * 8}%)"/>`)}`,
  // Rings around a point
  (w, h, a, b) =>
    `<path d="M0 0H${w}V${h}H0Z" fill="hsl(${a} 80% 52%)"/>
    ${range(9, (i) => `<circle cx="${w / 2}" cy="${h * 0.62}" r="${h * (0.62 - i * 0.068)}" fill="hsl(${i % 2 ? a : b} ${80 - i * 3}% ${i % 2 ? 46 : 62 - i * 2}%)"/>`)}
    <path d="M${w / 2 - 9} ${h * 0.7}q9 -46 18 0z" fill="hsl(${a} 60% 10%)"/><circle cx="${w / 2}" cy="${h * 0.565}" r="6" fill="hsl(${a} 60% 10%)"/>`,
  // A tower block at night
  (w, h, a, b) =>
    `${sky(w, h, `hsl(${a} 60% 22%)`, `hsl(${a} 60% 40%)`)}
    <path d="M${w * 0.2} ${h * 0.16}H${w * 0.8}V${h}H${w * 0.2}Z" fill="hsl(${a} 55% 10%)"/>
    ${range(40, (i) => `<rect x="${w * (0.25 + (i % 5) * 0.106)}" y="${h * (0.21 + Math.floor(i / 5) * 0.095)}" width="${w * 0.07}" height="${h * 0.055}" fill="${(i * 7) % 11 < 3 ? `hsl(${b} 95% 66%)` : `hsl(${a} 45% 20%)`}"/>`)}`,
  // A boat on striped water
  (w, h, a, b) =>
    `${sky(w, h, `hsl(${b} 85% 64%)`, `hsl(${b} 80% 78%)`)}
    <circle cx="${w * 0.35}" cy="${h * 0.45}" r="${h * 0.17}" fill="hsl(${a} 85% 56%)"/>
    ${range(8, (i) => `<path d="M0 ${h * (0.52 + i * 0.06)}Q${w * 0.25} ${h * (0.49 + i * 0.06)} ${w / 2} ${h * (0.52 + i * 0.06)}T${w} ${h * (0.52 + i * 0.06)}V${h}H0Z" fill="hsl(${a} 65% ${50 - i * 5}%)"/>`)}
    <path d="M${w * 0.55} ${h * 0.6}h${h * 0.17}l-14 15h-${h * 0.09}z" fill="hsl(${a} 60% 9%)"/><path d="M${w * 0.55 + h * 0.08} ${h * 0.59}v-${h * 0.15}l${h * 0.07} ${h * 0.13}z" fill="#fff"/>`,
  // A forest with one lit window
  (w, h, a, b) =>
    `${sky(w, h, `hsl(${b} 60% 70%)`, `hsl(${a} 45% 45%)`)}
    ${range(3, (row) => range(9, (i) => `<path d="M${w * (i / 8 - 0.02 * row)} ${h * (0.3 + row * 0.16 + ((i * 5) % 4) * 0.025)}l${w * 0.1} ${h * 0.5}h-${w * 0.2}z" fill="hsl(${a} 50% ${32 - row * 10}%)"/>`))}
    <path d="M${w * 0.42} ${h * 0.8}l${w * 0.09} -${h * 0.06}l${w * 0.09} ${h * 0.06}v${h * 0.12}h-${w * 0.18}z" fill="hsl(${a} 50% 6%)"/><rect x="${w * 0.48}" y="${h * 0.82}" width="${w * 0.06}" height="${h * 0.045}" fill="hsl(${b} 95% 65%)"/>`,
  // Stairs up to a door
  (w, h, a, b) =>
    `<path d="M0 0H${w}V${h}H0Z" fill="hsl(${a} 70% 44%)"/>
    <path d="M${w * 0.4} ${h * 0.34}h${w * 0.2}v-${h * 0.17}a${w * 0.1} ${w * 0.1} 0 0 0 -${w * 0.2} 0z" fill="hsl(${b} 95% 80%)"/>
    ${range(8, (i) => `<path d="M${w * (0.4 - i * 0.05)} ${h * (0.34 + i * 0.083)}h${w * (0.2 + i * 0.1)}v${h * 0.084}h-${w * (0.2 + i * 0.1)}z" fill="hsl(${a} 65% ${i % 2 ? 24 : 34}%)"/>`)}
    <path d="M${w / 2 - 6} ${h * 0.7}l3 -34h6l3 34z" fill="hsl(${b} 90% 72%)"/><circle cx="${w / 2}" cy="${h * 0.565}" r="5" fill="hsl(${b} 90% 72%)"/>`,
  // An eclipse
  (w, h, a, b) =>
    `${sky(w, h, `hsl(${a} 70% 10%)`, `hsl(${a} 75% 34%)`)}
    <circle cx="${w / 2}" cy="${h * 0.4}" r="${h * 0.23}" fill="hsl(${b} 95% 62%)" opacity=".35"/>
    <circle cx="${w / 2}" cy="${h * 0.4}" r="${h * 0.18}" fill="hsl(${b} 95% 70%)"/><circle cx="${w / 2 + 4}" cy="${h * 0.405}" r="${h * 0.165}" fill="hsl(${a} 70% 8%)"/>
    <path d="M0 ${h * 0.82}Q${w / 2} ${h * 0.72} ${w} ${h * 0.82}V${h}H0Z" fill="hsl(${a} 60% 7%)"/>`,
]

const sky = (w: number, h: number, top: string, bottom: string) =>
  `<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><path d="M0 0H${w}V${h}H0Z" fill="url(#s)"/>`

function drawing(seed: number, w: number, h: number) {
  const hue = (seed * 67) % 360
  const second = (hue + [45, 180, 150, 210, 60][seed % 5]) % 360
  const scene = scenes[seed % scenes.length](w, h, hue, second)
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${scene}</svg>`,
  )}`
}

export const drawPoster = (seed: number) => drawing(seed, 200, 300)
export const drawStill = (seed: number) => drawing(seed, 480, 270)

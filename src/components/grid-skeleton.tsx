import { m } from '@/paraglide/messages.js'
import { cardGrid } from './title-link'

/** Columns by the width of the window, as the classes beside them say. */
export const layouts = {
  cards: {
    className: cardGrid,
    columns: [
      [1280, 5],
      [1024, 4],
      [640, 3],
      [0, 2],
    ],
    gap: 12,
    /** Of a poster and the text below it. */
    height: (width: number) => width * 1.5 + 90,
    skeleton: 'aspect-[2/3.6] rounded-3xl',
  },
  people: {
    className:
      'grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-4 lg:grid-cols-6 leading-tight',
    columns: [
      [1024, 6],
      [640, 4],
      [0, 2],
    ],
    gap: 32,
    height: (width: number) => width * 1.25 + 60,
    skeleton: 'aspect-4/5 rounded-art',
  },
  names: {
    className: 'grid gap-2.5 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3',
    columns: [
      [1280, 3],
      [640, 2],
      [0, 1],
    ],
    gap: 12,
    height: () => 72,
    skeleton: 'h-18 rounded-art',
  },
} as const
export type Layout = keyof typeof layouts

/** The place of entries that are on their way. */
export function GridSkeleton({
  layout = 'cards',
  count = 10,
}: {
  layout?: Layout
  count?: number
}) {
  const { className, skeleton } = layouts[layout]
  return (
    <div role="status">
      <span className="sr-only">{m.loading()}</span>
      <div aria-hidden="true" className={className}>
        {Array.from({ length: count }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: they are all the same
            key={i}
            className={`skeleton ${skeleton}`}
          />
        ))}
      </div>
    </div>
  )
}

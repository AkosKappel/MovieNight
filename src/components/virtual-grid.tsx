import { useWindowVirtualizer, type VirtualItem } from '@tanstack/react-virtual'
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

import { type Layout, layouts } from './grid-skeleton'

/** Rows kept beyond the edges of the screen, also for the Tab key to reach. */
const ROWS_BEYOND = 3

/** Undefined on the server, where every entry is shown. */
function useColumns(layout: Layout) {
  return useSyncExternalStore(
    (listener) => {
      window.addEventListener('resize', listener)
      return () => window.removeEventListener('resize', listener)
    },
    () =>
      layouts[layout].columns.find(([from]) => window.innerWidth >= from)?.[1],
    () => undefined,
  )
}

export interface Sizes {
  columns: number
  rows: VirtualItem[]
}

/** A grid of any length of which only the rows near the screen exist. */
export function VirtualGrid<T>({
  items,
  layout = 'cards',
  keyOf,
  total = items.length,
  sizes,
  onLeave,
  children,
}: {
  items: T[]
  layout?: Layout
  keyOf: (item: T) => string | number
  /** Number of entries in the whole list, -1 when it is not known. */
  total?: number
  /** Heights measured on an earlier visit, so that the page can return to its place. */
  sizes?: Sizes
  onLeave?: (sizes: Sizes) => void
  children: (item: T) => ReactNode
}) {
  const { className, gap, height } = layouts[layout]
  const list = useRef<HTMLUListElement>(null)
  const columns = useColumns(layout)
  const [top, setTop] = useState(0)
  const virtualizer = useWindowVirtualizer({
    enabled: columns !== undefined,
    count: Math.ceil(items.length / (columns ?? 1)),
    estimateSize: () =>
      height((list.current?.clientWidth ?? window.innerWidth) / (columns ?? 1)),
    gap,
    overscan: ROWS_BEYOND,
    scrollMargin: top,
    initialRect: columns
      ? { width: window.innerWidth, height: window.innerHeight }
      : undefined,
    initialMeasurementsCache: sizes?.columns === columns ? sizes?.rows : [],
  })

  // Runs after every change, because what stands above the list can grow.
  useLayoutEffect(() => {
    const now = list.current?.getBoundingClientRect().top ?? 0
    setTop(Math.round(now + window.scrollY))
  })

  const measured = useRef(columns)
  useEffect(() => {
    if (measured.current !== undefined && measured.current !== columns)
      virtualizer.measure()
    measured.current = columns
  }, [columns, virtualizer])

  const leave = useRef<() => void>(undefined)
  leave.current = () =>
    columns && onLeave?.({ columns, rows: virtualizer.takeSnapshot() })
  useEffect(() => () => leave.current?.(), [])

  const rows = virtualizer.getVirtualItems()
  const first = rows[0]
  const last = rows.at(-1)
  const from = columns && first ? first.index * columns : 0
  const to = columns && last ? (last.index + 1) * columns : items.length
  return (
    <ul
      ref={list}
      className={className}
      style={
        first &&
        last && {
          paddingTop: first.start - top,
          paddingBottom: Math.max(
            virtualizer.getTotalSize() - (last.end - top),
            0,
          ),
        }
      }
    >
      {items.slice(from, to).map((item, i) => {
        const index = from + i
        const isFirst = columns !== undefined && index % columns === 0
        return (
          <li
            key={keyOf(item)}
            ref={isFirst ? virtualizer.measureElement : undefined}
            data-index={isFirst ? index / columns : undefined}
            aria-posinset={index + 1}
            aria-setsize={total}
            className="reveal min-w-0"
          >
            {children(item)}
          </li>
        )
      })}
    </ul>
  )
}

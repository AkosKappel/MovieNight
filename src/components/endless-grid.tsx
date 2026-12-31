import { CircleCheck, CloudOff, RotateCw } from 'lucide-react'
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react'

import { MAX_PAGES } from '@/lib/browse'
import { useOnline } from '@/lib/offline'
import { m } from '@/paraglide/messages.js'
import { GridSkeleton, type Layout } from './grid-skeleton'
import { type Sizes, VirtualGrid } from './virtual-grid'

/** Then a button asks, so that the end of the page can be reached at all. */
const PAGES_IN_A_ROW = 10
/** Starts to load this long before the end is on the screen. */
const AHEAD = '1400px'
const LISTS_KEPT = 12

export interface Page<T> {
  items: T[]
  hasMore: boolean
}
interface Loaded<T> extends Page<T> {
  page: number
  sizes?: Sizes
}

/** Lists as they were left, so that "back" returns to the same place. */
const kept = new Map<string, Loaded<unknown>>()
function keep(id: string, list: Loaded<unknown>) {
  kept.delete(id)
  kept.set(id, list)
  if (kept.size > LISTS_KEPT) kept.delete([...kept.keys()][0])
}

interface Props<T> {
  /** Names the list; another one starts from its own first page. */
  id: string
  first: Page<T>
  load: (page: number) => Promise<Page<T>>
  keyOf: (item: T) => string | number
  layout?: Layout
  total?: number
  children: (item: T) => ReactNode
}

/** Loads the next page while the end comes nearer. */
export function EndlessGrid<T>(props: Props<T>) {
  const id = `${props.id} ${props.first.items.map(props.keyOf)}`
  return <Endless key={id} {...props} id={id} />
}

function Endless<T>({
  id,
  first,
  load,
  keyOf,
  layout = 'cards',
  total = -1,
  children,
}: Props<T>) {
  const [list, setList] = useState<Loaded<T>>(
    () => (kept.get(id) as Loaded<T> | undefined) ?? { ...first, page: 1 },
  )
  const [status, setStatus] = useState<'ready' | 'loading' | 'failed'>('ready')
  const online = useOnline()
  const box = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  /** Where the keyboard goes on after the button. */
  const next = useRef<number>(null)
  const { items, page, hasMore } = list
  const automatic = hasMore && status === 'ready' && page % PAGES_IN_A_ROW !== 0

  /** The end can come into sight twice before the page shows that it is loading. */
  const busy = useRef(false)

  async function more() {
    if (busy.current) return
    busy.current = true
    setStatus('loading')
    try {
      const answer = await load(page + 1)
      const known = new Set(items.map(keyOf))
      const longer = {
        ...list,
        ...answer,
        // An entry can move to the next page between two requests.
        items: [
          ...items,
          ...answer.items.filter((item) => !known.has(keyOf(item))),
        ],
        page: page + 1,
      }
      keep(id, longer)
      setList(longer)
      setStatus('ready')
    } catch {
      setStatus('failed')
    }
    busy.current = false
  }
  const onNear = useEffectEvent(more)

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new page moves the end, which has to be looked at again
  useEffect(() => {
    if (!automatic || !end.current) return
    const observer = new IntersectionObserver(
      // A busy browser reports several changes at once; the last one holds.
      (entries) => entries.at(-1)?.isIntersecting && onNear(),
      { rootMargin: `${AHEAD} 0px` },
    )
    observer.observe(end.current)
    return () => observer.disconnect()
  }, [automatic, page])

  useEffect(() => {
    if (next.current === null || items.length <= next.current) return
    box.current
      ?.querySelector<HTMLElement>(`[aria-posinset="${next.current + 1}"] a`)
      ?.focus({ preventScroll: true })
    next.current = null
  }, [items.length])

  const byHand = () => {
    next.current = items.length
    more()
  }
  const button =
    'flex min-h-14 items-center gap-2.5 rounded-button bg-ground-ink px-7 font-bold text-ground'
  return (
    <div ref={box} className="grid grid-cols-1 gap-8">
      <VirtualGrid
        items={items}
        keyOf={keyOf}
        layout={layout}
        total={hasMore ? total : items.length}
        sizes={list.sizes}
        onLeave={(sizes) => keep(id, { ...(kept.get(id) ?? list), sizes })}
      >
        {children}
      </VirtualGrid>
      <div ref={end}>
        {status === 'loading' && <GridSkeleton layout={layout} count={5} />}
        {status === 'failed' && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 rounded-art bg-chip p-6 text-lg"
          >
            <CloudOff className="size-7" />
            <p>{online ? m.more_failed() : m.more_offline()}</p>
            <button type="button" className={button} onClick={byHand}>
              <RotateCw />
              {m.try_again()}
            </button>
          </div>
        )}
        {hasMore && status === 'ready' && !automatic && (
          <div className="grid justify-items-center">
            <button type="button" className={button} onClick={byHand}>
              {m.browse_more()}
            </button>
          </div>
        )}
        {!hasMore && page > 1 && (
          <p className="flex items-center justify-center gap-2.5 text-center">
            <CircleCheck />
            {page === MAX_PAGES ? m.browse_end() : m.more_done()}
          </p>
        )}
      </div>
    </div>
  )
}

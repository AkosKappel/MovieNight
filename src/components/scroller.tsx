import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  type DOMAttributes,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react'

import { scrollBehaviour } from '@/lib/motion'
import { m } from '@/paraglide/messages.js'

/** How far the mouse may move before a click becomes a drag, in pixels. */
const DRAG_FROM = 6
/** How long a row goes on after the mouse lets go, in milliseconds. */
const GLIDE = 220

/** A row that scrolls sideways: by touch, wheel, arrows, dragging or the keyboard. */
export function Scroller({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  const row = useRef<HTMLElement>(null)
  const [more, setMore] = useState({ before: false, after: false })
  useEffect(() => {
    const element = row.current
    if (!element) return
    const look = () => {
      const { scrollLeft, scrollWidth, clientWidth } = element
      const before = scrollLeft > 4
      const after = scrollLeft < scrollWidth - clientWidth - 4
      setMore((old) =>
        old.before === before && old.after === after ? old : { before, after },
      )
    }
    const sizes = new ResizeObserver(look)
    sizes.observe(element)
    if (element.firstElementChild) sizes.observe(element.firstElementChild)
    element.addEventListener('scroll', look, { passive: true })
    return () => {
      sizes.disconnect()
      element.removeEventListener('scroll', look)
    }
  }, [])

  const turn = (direction: 1 | -1) => {
    const element = row.current
    element?.scrollBy({
      left: direction * element.clientWidth * 0.85,
      behavior: scrollBehaviour(),
    })
  }
  const arrow =
    'absolute top-1/2 z-1 hidden size-13 -translate-y-1/2 place-items-center rounded-full bg-ground text-ground-ink shadow-xl ring-1 ring-ground-ink/15 duration-150 hover:scale-108 active:scale-95 motion-safe:transition-transform pointer-fine:grid'

  return (
    <div className="relative min-w-0">
      <section
        ref={row}
        aria-label={m.scrollable({ label })}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling area must be reachable by keyboard
        tabIndex={0}
        // Positioned, so that hidden labels inside are clipped too.
        className="relative snap-x [scroll-padding-inline:var(--gutter)] overflow-x-auto pb-3 select-none focus-visible:-outline-offset-4"
        {...useDrag(row)}
      >
        <ul className="strip flex w-max gap-3 gutter">{children}</ul>
      </section>
      {/* The keyboard scrolls the row itself, so the arrows are no stop for it. */}
      {more.before && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={m.previous()}
          onClick={() => turn(-1)}
          className={`left-[max(0.5rem,calc(var(--gutter)-1.625rem))] ${arrow}`}
        >
          <ChevronLeft className="size-6" />
        </button>
      )}
      {more.after && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={m.next()}
          onClick={() => turn(1)}
          className={`right-[max(0.5rem,calc(var(--gutter)-1.625rem))] ${arrow}`}
        >
          <ChevronRight className="size-6" />
        </button>
      )}
    </div>
  )
}

/** Dragging with a mouse. Fingers scroll by themselves. */
function useDrag(
  row: RefObject<HTMLElement | null>,
): DOMAttributes<HTMLElement> {
  const drag = useRef<{ x: number; time: number; speed: number }>(null)
  const moved = useRef(false)

  const end = () => {
    const element = row.current
    const speed = drag.current?.speed ?? 0
    drag.current = null
    if (!element || !moved.current) return
    // Glides on to the start of the nearest card.
    const cards = [...element.querySelectorAll('li')]
    const start = cards[0]?.offsetLeft ?? 0
    const aim = element.scrollLeft - speed * GLIDE
    const left = Math.min(
      cards
        .map((card) => card.offsetLeft - start)
        .reduce(
          (best, one) =>
            Math.abs(one - aim) < Math.abs(best - aim) ? one : best,
          0,
        ),
      element.scrollWidth - element.clientWidth,
    )
    if (Math.abs(left - element.scrollLeft) < 1) {
      element.style.scrollSnapType = ''
      return
    }
    // Snapping would jump there at once, so it comes back afterwards.
    element.addEventListener(
      'scrollend',
      () => {
        element.style.scrollSnapType = ''
      },
      { once: true },
    )
    element.scrollTo({ left, behavior: scrollBehaviour() })
  }

  return {
    onPointerDown: ({ pointerType, button, clientX, timeStamp }) => {
      moved.current = false
      if (pointerType !== 'mouse' || button !== 0) return
      drag.current = { x: clientX, time: timeStamp, speed: 0 }
    },
    onPointerMove: ({ clientX, pointerId, timeStamp }) => {
      const element = row.current
      const from = drag.current
      if (!element || !from) return
      const distance = clientX - from.x
      if (!moved.current) {
        if (Math.abs(distance) < DRAG_FROM) return
        moved.current = true
        element.setPointerCapture(pointerId)
        element.style.scrollSnapType = 'none'
      }
      element.scrollLeft -= distance
      drag.current = {
        x: clientX,
        time: timeStamp,
        speed: distance / Math.max(timeStamp - from.time, 1),
      }
    },
    onPointerUp: end,
    onPointerCancel: end,
    // The browser would drag the link or the picture instead.
    onDragStart: (event) => event.preventDefault(),
    onClickCapture: (event) => {
      if (!moved.current) return
      event.preventDefault()
      event.stopPropagation()
    },
  }
}

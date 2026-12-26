import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

import { addDays, addMonths, weekdays, weeksAround } from '@/lib/calendar'
import { capitalize, formatDate, formatMonth } from '@/lib/format'
import { m } from '@/paraglide/messages.js'

const keys: Record<string, (day: string) => string> = {
  ArrowLeft: (day) => addDays(day, -1),
  ArrowRight: (day) => addDays(day, 1),
  ArrowUp: (day) => addDays(day, -7),
  ArrowDown: (day) => addDays(day, 7),
  PageUp: (day) => addMonths(day, -1),
  PageDown: (day) => addMonths(day, 1),
}

/** A day up to `max`, or none. */
export function DatePicker({
  label,
  value,
  max,
  className = '',
  onChange,
}: {
  label: string
  value: string | null
  max: string
  className?: string
  onChange: (value: string | null) => void
}) {
  const id = useId()
  const popup = useRef<HTMLDivElement>(null)
  /** The day the keyboard is at; its month is the one shown. */
  const [day, setDay] = useState(value ?? max)
  const byKeyboard = useRef(false)

  useEffect(() => {
    if (!byKeyboard.current) return
    byKeyboard.current = false
    popup.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus()
  }, [day])

  const show = (next: string) => setDay(next > max ? max : next)
  const choose = (next: string | null) => {
    popup.current?.hidePopover()
    if (next !== value) onChange(next)
  }
  const step = (label: string, months: number, Icon: typeof ChevronLeft) => (
    <button
      type="button"
      aria-label={label}
      disabled={months > 0 && day.slice(0, 7) >= max.slice(0, 7)}
      onClick={() => show(addMonths(day, months))}
      className="grid size-11 place-items-center rounded-full hover:bg-chip disabled:opacity-30"
    >
      <Icon />
    </button>
  )
  const plain =
    'min-h-11 flex-1 rounded-2xl bg-chip px-4 font-bold hover:bg-ground-ink hover:text-ground'

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        className={`flex items-center gap-2.5 text-left ${className}`}
      >
        <CalendarDays />
        <span className="sr-only">{label}: </span>
        {value ? formatDate(value) : m.seen_undated()}
      </button>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the keys belong to the days inside */}
      <div
        ref={popup}
        id={id}
        popover="auto"
        onToggle={(event) => event.newState === 'open' && setDay(value ?? max)}
        onKeyDown={(event) => {
          const move = keys[event.key]
          if (!move || !(event.target as HTMLElement).dataset.day) return
          event.preventDefault()
          byKeyboard.current = true
          show(move(day))
        }}
        className="popup anchored w-[min(22rem,calc(100vw-2rem))] rounded-panel p-3"
      >
        <div className="flex items-center justify-between">
          <span className="flex">
            {step(m.date_previous_year(), -12, ChevronsLeft)}
            {step(m.date_previous_month(), -1, ChevronLeft)}
          </span>
          <strong aria-live="polite">
            {capitalize(formatMonth(day.slice(0, 7)))}
          </strong>
          <span className="flex">
            {step(m.date_next_month(), 1, ChevronRight)}
            {step(m.date_next_year(), 12, ChevronsRight)}
          </span>
        </div>
        <table className="my-2 w-full table-fixed text-center">
          <thead>
            <tr>
              {weekdays().map(({ short, long }) => (
                <th key={long} abbr={long} className="py-1 text-sm font-medium">
                  {short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeksAround(day).map((week) => (
              <tr key={week[0]}>
                {week.map((one) => (
                  <td key={one} className="p-0">
                    {one.slice(0, 7) === day.slice(0, 7) && (
                      <button
                        type="button"
                        data-day={one}
                        tabIndex={one === day ? 0 : -1}
                        aria-label={formatDate(one)}
                        aria-pressed={one === value}
                        disabled={one > max}
                        onClick={() => choose(one)}
                        className={`mx-auto grid size-11 place-items-center rounded-full font-bold tabular-nums hover:bg-chip disabled:font-medium disabled:opacity-35 aria-pressed:bg-ground-ink aria-pressed:text-ground ${one === max ? 'inset-ring-2 inset-ring-current' : ''}`}
                      >
                        {Number(one.slice(8))}
                      </button>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex gap-2">
          <button type="button" className={plain} onClick={() => choose(max)}>
            {m.date_today()}
          </button>
          <button type="button" className={plain} onClick={() => choose(null)}>
            {m.seen_undated()}
          </button>
        </div>
      </div>
    </>
  )
}

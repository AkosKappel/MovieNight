import { useHydrated } from '@tanstack/react-router'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { useId, useRef } from 'react'

import {
  decades,
  FIRST_YEAR,
  type Filters,
  LAST_YEAR,
  yearsName,
} from '@/lib/browse'
import { m } from '@/paraglide/messages.js'
import { field } from './field'

type Years = Pick<Filters, 'from' | 'to'>

/** A decade with one press, or any first and last year. */
export function YearFilter({
  from,
  to,
  onChange,
}: Years & { onChange: (years: Years) => void }) {
  const id = useId()
  const popup = useRef<HTMLDivElement>(null)
  const hydrated = useHydrated()
  const name = yearsName({ from, to })
  const choose = (years: Years) => {
    popup.current?.hidePopover()
    onChange(years)
  }
  const input = (name: 'from' | 'to', label: string, value?: number) => (
    <label className="grid min-w-0 flex-1 gap-1.5 font-bold">
      {label}
      <input
        type="number"
        inputMode="numeric"
        name={name}
        min={FIRST_YEAR}
        max={LAST_YEAR}
        defaultValue={value}
        className={`w-full ${field}`}
      />
    </label>
  )
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        disabled={!hydrated}
        // The hidden label must stay inside, or it widens the page on a phone.
        className={`relative flex min-h-12 shrink-0 items-center gap-2.5 rounded-button pr-3.5 pl-4 font-bold duration-150 motion-safe:transition-shadow ${name ? 'bg-ground-ink text-ground' : 'bg-chip inset-ring-ground-ink/50 hover:inset-ring-2'}`}
      >
        <CalendarDays />
        <span className="sr-only">{m.filter_years()}: </span>
        {name || m.filter_decade_any()}
        <ChevronDown className="size-4.5" />
      </button>
      <div
        ref={popup}
        id={id}
        popover="auto"
        className="popup anchored w-[min(22rem,calc(100vw-2rem))] rounded-panel p-4"
      >
        <form
          // Years chosen elsewhere, such as by "back", replace what is typed.
          key={`${from} ${to}`}
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const data = new FormData(event.currentTarget)
            const [first, last] = ['from', 'to'].map(
              (name) => Number(data.get(name)) || undefined,
            )
            choose(
              first && last && first > last
                ? { from: last, to: first }
                : { from: first, to: last },
            )
          }}
        >
          <div className="flex gap-2">
            {input('from', m.filter_year_from(), from)}
            {input('to', m.filter_year_to(), to)}
          </div>
          <button
            type="submit"
            className="min-h-12 rounded-button bg-ground-ink px-5 font-bold text-ground"
          >
            {m.filter_years_apply()}
          </button>
        </form>
        <div className="mt-4 grid grid-cols-3 gap-1.5">
          {decades.map((decade) => {
            const chosen = from === decade && to === decade + 9
            return (
              <button
                key={decade}
                type="button"
                aria-pressed={chosen}
                onClick={() =>
                  choose(
                    chosen
                      ? { from: undefined, to: undefined }
                      : { from: decade, to: decade + 9 },
                  )
                }
                className="min-h-11 rounded-2xl bg-chip px-1 font-bold hover:bg-ground-ink hover:text-ground aria-pressed:bg-ground-ink aria-pressed:text-ground"
              >
                {m.filter_decade_value({ decade, end: decade + 9 })}
              </button>
            )
          })}
        </div>
      </div>
    </>
  )
}

import { Select as Base } from '@base-ui/react/select'
import { useHydrated } from '@tanstack/react-router'
import { Check, ChevronDown, type LucideIcon, Search } from 'lucide-react'

import { imageUrl } from '@/lib/image'
import { m } from '@/paraglide/messages.js'

/** Longer lists get a field to narrow them down. */
const SEARCHED = 12
/** Of several values, the button names this many and counts the rest. */
const NAMED = 2

export interface Option {
  value: string
  label: string
  /** Picture of a streaming service. */
  logo?: string | null
}

/** Such as "Comedy, Horror +3 more". */
function namesOf(chosen: Option[]) {
  const names = chosen
    .slice(0, NAMED)
    .map(({ label }) => label)
    .join(', ')
  const count = chosen.length - NAMED
  return count > 0 ? m.select_more({ names, count }) : names
}

export function Select({
  label,
  value,
  options,
  chosen = false,
  Icon,
  className = 'min-h-12',
  summary,
  onChange,
}: {
  label: string
  options: Option[]
  /** Stands out when something other than the default is chosen. */
  chosen?: boolean
  Icon?: LucideIcon
  className?: string
} & (
  | { value: string; summary?: undefined; onChange: (value: string) => void }
  /** Several at once. `summary` makes the button's text from their names. */
  | {
      value: string[]
      summary: (names: string) => string
      onChange: (value: string[]) => void
    }
)) {
  // A choice made before the script runs would be lost.
  const hydrated = useHydrated()
  const searched = options.length > SEARCHED
  const select = (
    <Base.Root<string, boolean>
      multiple={Array.isArray(value)}
      items={options}
      value={value}
      onValueChange={(next) =>
        next !== null && (onChange as (value: typeof next) => void)(next)
      }
      disabled={!hydrated}
    >
      <Base.Trigger
        aria-label={label}
        className={`group inline-flex max-w-full shrink-0 items-center gap-2.5 rounded-button pr-3.5 pl-4 font-bold duration-150 motion-safe:transition-shadow ${chosen ? 'bg-ground-ink text-ground' : 'bg-chip inset-ring-ground-ink/50 hover:inset-ring-2 data-popup-open:inset-ring-2'} ${className}`}
      >
        {Icon && <Icon />}
        <Base.Value className="min-w-0 truncate">
          {summary?.(
            namesOf(options.filter((option) => value.includes(option.value))),
          )}
        </Base.Value>
        <ChevronDown className="size-4.5 duration-200 group-data-popup-open:rotate-180 motion-safe:transition-transform" />
      </Base.Trigger>
      <Base.Portal>
        <Base.Positioner
          sideOffset={8}
          alignItemWithTrigger={false}
          collisionPadding={12}
          className="z-40 outline-none"
        >
          <Base.Popup className="popup flex max-h-[min(26rem,var(--available-height))] max-w-(--available-width) min-w-[max(var(--anchor-width),13rem)] origin-(--transform-origin) flex-col overflow-hidden rounded-art p-1.5 outline-none">
            {searched && (
              <div className="mb-1.5 flex items-center gap-2.5 rounded-2xl bg-chip px-3.5">
                <Search />
                <Base.Input
                  aria-label={m.select_filter()}
                  placeholder={m.select_filter()}
                  className="min-h-12 w-0 flex-1 bg-transparent font-bold outline-none placeholder:font-medium placeholder:text-current/75"
                />
              </div>
            )}
            {searched && (
              <Base.Empty className="not-empty:p-4">
                {m.select_none()}
              </Base.Empty>
            )}
            <Base.List
              aria-label={label}
              className="min-h-0 scroll-py-1.5 overflow-y-auto overscroll-contain outline-none"
            >
              {options.map(({ value, label, logo }) => (
                <Base.Item
                  key={value}
                  value={value}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-1.5 leading-tight font-bold outline-none select-none data-highlighted:bg-chip data-selected:bg-ground-ink data-selected:text-ground"
                >
                  {logo && (
                    <img
                      src={imageUrl(logo, 'w92')}
                      alt=""
                      loading="lazy"
                      className="-ml-1.5 size-8 rounded-lg"
                    />
                  )}
                  <Base.ItemText className="min-w-0 flex-1">
                    {label}
                  </Base.ItemText>
                  <Base.ItemIndicator>
                    <Check className="size-4.5" />
                  </Base.ItemIndicator>
                </Base.Item>
              ))}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  )
  return searched ? (
    <Base.FilterProvider autoHighlight>{select}</Base.FilterProvider>
  ) : (
    select
  )
}

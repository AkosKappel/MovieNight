import { LoaderCircle, Search, X } from 'lucide-react'
import { type ComponentProps, useRef } from 'react'

import { m } from '@/paraglide/messages.js'

/** A place to type in. */
export const field =
  'min-h-12 min-w-0 rounded-button bg-chip px-4 font-bold inset-ring-[1.5px] inset-ring-current/50 duration-150 placeholder:font-medium placeholder:text-current/75 hover:inset-ring-current focus-visible:inset-ring-[2.5px] focus-visible:inset-ring-current focus-visible:outline-none motion-safe:transition-shadow'

/** With a magnifier, and a button that empties it. */
export function SearchField({
  value,
  onChange,
  label,
  placeholder = label,
  busy = false,
  className = '',
  ...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: string
  onChange: (value: string) => void
  label: string
  busy?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className={`relative flex items-center ${className}`}>
      <Search className="pointer-events-none absolute left-[1em]" />
      <input
        ref={input}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full self-stretch pr-12 pl-[2.9em]! ${field}`}
        {...props}
      />
      {busy ? (
        <LoaderCircle className="absolute right-4 motion-safe:animate-spin" />
      ) : (
        value && (
          <button
            type="button"
            aria-label={m.search_clear()}
            onClick={() => {
              onChange('')
              input.current?.focus()
            }}
            className="absolute right-1 grid size-11 place-items-center rounded-full"
          >
            <X />
          </button>
        )
      )}
    </div>
  )
}

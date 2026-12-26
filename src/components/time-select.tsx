import { Clock } from 'lucide-react'

import { Select } from './select'

const quarters = Array.from(
  { length: 96 },
  (_, i) =>
    `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`,
)

/** A time of the day such as "20:15". `none` is offered as the choice of no time. */
export function TimeSelect({
  label,
  value,
  none,
  onChange,
}: {
  label: string
  value: string
  none?: string
  onChange: (value: string) => void
}) {
  // The clock rarely stands at a quarter.
  const times =
    !value || quarters.includes(value) ? quarters : [...quarters, value].sort()
  return (
    <Select
      label={label}
      value={value}
      Icon={Clock}
      className="min-h-12 tabular-nums"
      options={[
        ...(none ? [{ value: '', label: none }] : []),
        ...times.map((time) => ({ value: time, label: time })),
      ]}
      onChange={onChange}
    />
  )
}

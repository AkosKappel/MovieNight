import { Link } from '@tanstack/react-router'
import {
  AlarmClock,
  Columns2,
  Monitor,
  Moon,
  ScanEye,
  Settings,
  Sun,
  ThumbsUp,
  UsersRound,
  Waypoints,
} from 'lucide-react'

import { setTheme, useTheme } from '@/lib/theme'
import { m } from '@/paraglide/messages.js'

const links = [
  { to: '/room', label: m.room_title, text: m.room_tile, Icon: ThumbsUp },
  {
    to: '/marathon',
    label: m.marathon_title,
    text: m.marathon_tile,
    Icon: AlarmClock,
  },
  {
    to: '/compare',
    label: m.compare_title,
    text: m.compare_tile,
    Icon: Columns2,
  },
  {
    to: '/degrees',
    label: m.degrees_title,
    text: m.degrees_tile,
    Icon: Waypoints,
  },
  { to: '/guess', label: m.guess_title, text: m.guess_tile, Icon: ScanEye },
  {
    to: '/people',
    label: m.people_popular,
    text: m.people_intro,
    Icon: UsersRound,
  },
  {
    to: '/settings',
    label: m.footer_settings,
    text: m.settings_menu,
    Icon: Settings,
  },
] as const
const themes = [
  { value: 'system', label: m.theme_system, Icon: Monitor },
  { value: 'light', label: m.theme_light, Icon: Sun },
  { value: 'dark', label: m.theme_dark, Icon: Moon },
] as const

/** What does not fit into the header. The browser opens and closes it. */
export function MoreMenu() {
  return (
    <div
      id="more"
      popover="auto"
      className="popup fixed inset-auto top-[4.25rem] right-(--gutter) max-h-[calc(100dvh-6rem)] w-[min(23rem,calc(100vw-2rem))] origin-top-right overflow-y-auto rounded-panel p-2.5"
    >
      <nav aria-label={m.nav_more()}>
        {links.map(({ to, label, text, Icon }) => (
          <Link
            key={to}
            to={to}
            onClick={(event) =>
              event.currentTarget.closest<HTMLElement>('#more')?.hidePopover()
            }
            className="flex items-center gap-4 rounded-art p-2.5 leading-snug hover:bg-chip aria-[current=page]:bg-chip"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ground-ink text-ground">
              <Icon />
            </span>
            <span className="min-w-0">
              <strong className="block text-lg leading-tight tracking-tight">
                {label()}
              </strong>
              <span className="line-clamp-2 text-sm">{text()}</span>
            </span>
          </Link>
        ))}
      </nav>
      <ThemePicker />
    </div>
  )
}

export function ThemePicker() {
  const theme = useTheme()
  return (
    <fieldset
      aria-label={m.settings_theme()}
      className="mt-2 grid grid-cols-3 gap-1 rounded-art bg-chip p-1 text-ground-ink"
    >
      {themes.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
          className="flex min-h-11 items-center justify-center gap-2 rounded-2xl px-2 text-sm leading-tight font-bold duration-150 aria-pressed:bg-ground aria-pressed:shadow-sm motion-safe:transition-colors"
        >
          <Icon className="size-4.5" />
          {label()}
        </button>
      ))}
    </fieldset>
  )
}

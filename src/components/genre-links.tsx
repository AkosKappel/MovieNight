import { Link } from '@tanstack/react-router'
import {
  Baby,
  BookOpen,
  Clapperboard,
  Compass,
  Drama,
  Fingerprint,
  Ghost,
  HeartHandshake,
  History,
  Laugh,
  type LucideIcon,
  MessagesSquare,
  Mountain,
  Music,
  Newspaper,
  Palette,
  Rocket,
  Search,
  Shield,
  Siren,
  Sparkles,
  Sword,
  UsersRound,
  WandSparkles,
} from 'lucide-react'

import { genreList, type Kind } from '@/lib/browse'

/** By TMDB's IDs, see `genres` in lib/browse.ts. */
const icons: Record<number, LucideIcon> = {
  28: Sword,
  10759: Sword,
  12: Compass,
  16: Palette,
  35: Laugh,
  80: Siren,
  99: BookOpen,
  18: Drama,
  10751: UsersRound,
  10762: Baby,
  14: WandSparkles,
  36: History,
  27: Ghost,
  10402: Music,
  9648: Search,
  10749: HeartHandshake,
  878: Rocket,
  10765: Rocket,
  53: Fingerprint,
  10752: Shield,
  10768: Shield,
  37: Mountain,
  10763: Newspaper,
  10764: Sparkles,
  10766: Drama,
  10767: MessagesSquare,
}

export function GenreLinks({ kind }: { kind: Kind }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {genreList(kind).map(({ id, name }) => {
        const Icon = icons[id] ?? Clapperboard
        return (
          <li key={id} className="reveal">
            <Link
              to={kind === 'film' ? '/films' : '/tv'}
              search={{ genre: id }}
              className="group flex h-full min-h-28 flex-col justify-between gap-4 rounded-art bg-chip p-4 text-[clamp(1.0625rem,1.5vw,1.375rem)] leading-tight font-bold tracking-tight [overflow-wrap:anywhere] hyphens-auto duration-200 ease-settle hover:bg-ground-ink hover:text-ground motion-safe:transition-colors"
            >
              <Icon className="size-7 duration-300 ease-settle group-hover:scale-115 group-hover:-rotate-8 motion-safe:transition-transform" />
              {name}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

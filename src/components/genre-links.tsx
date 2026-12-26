import { Link } from '@tanstack/react-router'

import { genreList, type Kind } from '@/lib/browse'

/** Every genre as large type. */
export function GenreLinks({ kind }: { kind: Kind }) {
  return (
    <ul className="flex flex-wrap gap-x-[0.55em] text-[clamp(1.75rem,4vw,3.75rem)] leading-[1.12] font-bold tracking-[-0.045em]">
      {genreList(kind).map(({ id, name }) => (
        <li key={id}>
          <Link
            to={kind === 'film' ? '/films' : '/tv'}
            search={{ genre: id }}
            className="block min-h-11 decoration-[0.06em] underline-offset-[0.12em] hover:underline"
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  )
}

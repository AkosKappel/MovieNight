import { Link, useNavigate } from '@tanstack/react-router'

import type { Kind } from '@/lib/browse'
import { type Change, changes, offeredFor, toggled } from '@/lib/like'
import { m } from '@/paraglide/messages.js'
import type { getLike } from '@/server/titles.functions'
import { useRefreshing } from './progress'
import { Subpage } from './subpage'
import { cardGrid, cardSizes, TitleCard, TitleLink } from './title-link'
import { textLink } from './title-sections'

const wish =
  'inline-flex min-h-12 items-center rounded-button px-5 font-bold inset-ring-2 inset-ring-current/45 hover:inset-ring-current aria-pressed:bg-film-ink aria-pressed:text-film aria-pressed:inset-ring-0'

/** Titles with the themes of another, but shorter, newer and so on. */
export function LikePage({
  answer: { title, titles, hasServices },
  wishes,
}: {
  answer: Awaited<ReturnType<typeof getLike>>
  wishes: Change[]
}) {
  const navigate = useNavigate()
  const loading = useRefreshing()
  const choose = (change: Change) =>
    navigate({
      to: '.',
      search: { but: toggled(wishes, change) },
      replace: true,
      resetScroll: false,
    })
  return (
    <Subpage
      poster={title.poster}
      heading={m.like_title({ title: title.title })}
      back={
        <TitleLink title={title} className={textLink}>
          {title.title}
        </TitleLink>
      }
      intro={
        <>
          <p className="mt-4 text-lg text-pretty">{m.like_intro()}</p>
          <fieldset
            aria-label={m.like_wishes()}
            className="mt-5 flex flex-wrap gap-2"
          >
            {offeredFor(title.kind, title.runtime).map((change) =>
              change === 'mine' && !hasServices ? (
                <Link key={change} to="/settings" className={textLink}>
                  {m.filter_choose_services()}
                </Link>
              ) : (
                <button
                  key={change}
                  type="button"
                  aria-pressed={wishes.includes(change)}
                  onClick={() => choose(change)}
                  className={wish}
                >
                  {changes[change]()}
                </button>
              ),
            )}
          </fieldset>
        </>
      }
    >
      <div
        aria-busy={loading}
        className="gutter duration-200 aria-busy:opacity-50 motion-safe:transition-opacity"
      >
        {titles.length === 0 ? (
          <p
            role="status"
            className="max-w-[40ch] text-2xl font-bold text-pretty"
          >
            {m.like_none()}
          </p>
        ) : (
          <ul aria-label={m.like_intro()} className={cardGrid}>
            {titles.map((one) => (
              <li key={one.id} className="reveal">
                <TitleCard
                  title={one}
                  sizes={cardSizes}
                  note={[one.year, ...one.shared].filter(Boolean).join(', ')}
                />
              </li>
            ))}
          </ul>
        )}
        {wishes.includes('mine') && titles.length > 0 && (
          <p className="mt-8 text-sm">{m.justwatch()}</p>
        )}
      </div>
    </Subpage>
  )
}

/** The wishes as links, for the page of a title. */
export function LikeLinks({
  title,
}: {
  title: { kind: Kind; id: number; runtime: number | null }
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-2 text-xl font-bold tracking-tight">{m.like_open()}</p>
      {offeredFor(title.kind, title.runtime).map((change) => (
        <Link
          key={change}
          to={title.kind === 'film' ? '/film/$id/like' : '/tv/$id/like'}
          params={{ id: title.id }}
          search={{ but: [change] }}
          className={wish}
        >
          {changes[change]()}
        </Link>
      ))}
    </div>
  )
}

import { formatDate, formatRating } from '@/lib/format'
import { m } from '@/paraglide/messages.js'
import type { Reviews } from '@/server/tmdb/extras'
import { useShowAll } from './show-all'
import { Subpage } from './subpage'
import { TitleLink } from './title-link'
import { textLink } from './title-sections'

/** Longer reviews start folded. */
const LONG_REVIEW = 900

export function ReviewsPage({ title }: { title: Reviews }) {
  const { shown, button } = useShowAll(title.reviews, 6)
  return (
    <Subpage
      poster={title.poster}
      heading={m.reviews()}
      back={
        <TitleLink title={title} className={textLink}>
          {title.title}
        </TitleLink>
      }
      intro={
        title.reviews.length > 0 && (
          <p className="mt-4 text-lg">{m.reviews_source()}</p>
        )
      }
    >
      {title.reviews.length === 0 && (
        <p className="gutter text-xl">{m.reviews_empty()}</p>
      )}
      <div className="grid gap-14 gutter">
        {shown.map((review) => (
          <Review key={review.id} review={review} />
        ))}
        {button}
      </div>
    </Subpage>
  )
}

function Review({ review }: { review: Reviews['reviews'][number] }) {
  // Reviewers write Markdown; without its marks the text reads well enough.
  const text = review.text.replace(/[*_~]{1,3}|^#+ |^> ?/gm, '')
  const long = text.length > LONG_REVIEW
  return (
    <article className="grid gap-4 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-10">
      <header>
        <h2 className="text-2xl [overflow-wrap:anywhere]">{review.author}</h2>
        <p className="mt-2 text-white/80">{formatDate(review.date)}</p>
        {review.rating && (
          <p className="mt-2 text-xl font-bold">
            {m.fact_rating({ rating: formatRating(review.rating) })}
          </p>
        )}
      </header>
      <div className="max-w-[68ch]">
        <p
          lang="en"
          className="leading-relaxed text-pretty [overflow-wrap:anywhere] whitespace-pre-line"
        >
          {long ? `${text.slice(0, LONG_REVIEW).trimEnd()}…` : text}
        </p>
        <a href={review.url} className={textLink}>
          {long ? m.read_on() : m.reviews_original()}
        </a>
      </div>
    </article>
  )
}

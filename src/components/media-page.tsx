import { m } from '@/paraglide/messages.js'
import type { Media } from '@/server/tmdb/extras'
import { Galleries } from './gallery'
import { useShowAll } from './show-all'
import { Subpage } from './subpage'
import { TitleLink } from './title-link'
import { sectionHeading, textLink } from './title-sections'
import { VideoTile } from './video-tile'

export function MediaPage({ title }: { title: Media }) {
  const { videos, backdrops, posters } = title
  const empty = [videos, backdrops, posters].every((list) => !list.length)

  return (
    <Subpage
      poster={title.poster}
      heading={m.media_title()}
      back={
        <TitleLink title={title} className={textLink}>
          {title.title}
        </TitleLink>
      }
    >
      {empty && <p className="gutter text-xl">{m.media_empty()}</p>}
      <Videos videos={videos} backdrops={backdrops} />
      <Galleries
        label={m.media_viewer({ title: title.title })}
        groups={[
          {
            heading: m.media_images(),
            alt: (number) => m.media_still_alt({ number }),
            pictures: backdrops,
            wide: true,
          },
          {
            heading: m.media_posters(),
            alt: (number) => m.media_poster_alt({ number }),
            pictures: posters,
          },
        ]}
      />
    </Subpage>
  )
}

function Videos({ videos, backdrops }: Pick<Media, 'videos' | 'backdrops'>) {
  const { shown, button } = useShowAll(videos, 6)
  if (videos.length === 0) return null
  return (
    <section aria-labelledby="videos" className="grid gap-6 gutter">
      <h2 id="videos" className={sectionHeading}>
        {m.media_videos()}
      </h2>
      <ul className="grid gap-x-3 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((video, i) => (
          <li key={`${video.key}-${video.name}`}>
            <VideoTile
              videoKey={video.key}
              title={video.name}
              // YouTube's own previews would contact it before a click.
              image={backdrops[i % backdrops.length]?.image ?? null}
              label={
                video.type === 'Trailer' ? m.play_trailer() : m.play_video()
              }
            />
            <p className="mt-3 leading-tight font-bold">{video.name}</p>
          </li>
        ))}
      </ul>
      {button}
    </section>
  )
}

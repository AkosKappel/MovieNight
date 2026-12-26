import { imageUrl, photoSet } from '@/lib/image'

/** A person's photograph, or their initials when there is none. */
export function Portrait({
  name,
  photo,
  sizes,
  transitionId,
  className = '',
}: {
  name: string
  photo: string | null
  sizes: string
  /** Lets the portrait travel between pages; for the one on the person's page. */
  transitionId?: string
  className?: string
}) {
  if (photo) {
    return (
      <img
        src={imageUrl(photo, 'h632')}
        srcSet={photoSet(photo)}
        sizes={sizes}
        alt=""
        data-art=""
        loading={transitionId ? 'eager' : 'lazy'}
        fetchPriority={transitionId ? 'high' : 'auto'}
        style={
          transitionId
            ? { viewTransitionName: `poster-${transitionId}` }
            : undefined
        }
        width={421}
        height={632}
        className={`object-cover ${className}`}
      />
    )
  }
  return (
    <div
      aria-hidden="true"
      className={`@container grid place-items-center bg-film font-bold text-film-ink ${className}`}
    >
      <span className="text-[32cqw] tracking-tighter">{initials(name)}</span>
    </div>
  )
}

function initials(name: string) {
  const words = name.trim().split(/\s+/)
  const last = words.length > 1 ? words[words.length - 1] : ''
  return `${[...words[0]][0] ?? ''}${[...last][0] ?? ''}`.toUpperCase()
}

export function formatRuntime(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours && `${hours} h`, rest && `${rest} min`]
    .filter(Boolean)
    .join(' ')
}

/** The time on the user's clock when a film started at `start` is over. */
export function formatEnd(start: Date, minutes: number) {
  return new Date(start.getTime() + minutes * 60_000).toLocaleTimeString(
    'en-GB',
    { hour: '2-digit', minute: '2-digit' },
  )
}

const regions = new Intl.DisplayNames('en', { type: 'region' })
// Names that need an article in a sentence. Rare ones may be missing.
const withArticle = new Set(['AE', 'BS', 'DO', 'GB', 'MV', 'NL', 'PH', 'US'])

export function formatRegion(region: string) {
  const name = regions.of(region) ?? region
  return withArticle.has(region) ? `the ${name}` : name
}

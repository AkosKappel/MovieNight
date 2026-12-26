import { createFileRoute, notFound } from '@tanstack/react-router'

export const Route = createFileRoute('/tv/$id/season/$number')({
  params: {
    parse: ({ number }) => ({ number: Number(number) }),
    stringify: ({ number }) => ({ number: String(number) }),
  },
  // Season 0 holds the specials.
  beforeLoad: ({ params: { number } }) => {
    if (!Number.isSafeInteger(number) || number < 0) throw notFound()
  },
})

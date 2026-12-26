import { notFound } from '@tanstack/react-router'

/** Route options for pages below a TMDB ID. */
export const idParams = {
  parse: ({ id }: { id: string }) => ({ id: Number(id) }),
  stringify: ({ id }: { id: number }) => ({ id: String(id) }),
}

export function requireId({ params }: { params: { id: number } }) {
  if (!Number.isSafeInteger(params.id) || params.id < 1) throw notFound()
}

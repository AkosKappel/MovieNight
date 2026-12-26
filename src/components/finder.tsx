import { type ReactNode, useEffect, useState } from 'react'

import { m } from '@/paraglide/messages.js'
import { searchAll } from '@/server/titles.functions'
import type { SearchResults } from '@/server/tmdb/lists'
import { SearchField } from './field'

const TYPING_PAUSE_MS = 250

/** Looks for what is typed and hands the answer to `children`. */
export function Finder({
  label,
  placeholder,
  type,
  idle,
  children,
}: {
  label: string
  placeholder?: string
  type?: 'person' | 'series'
  /** Shown before anything is typed. */
  idle?: ReactNode
  children: (results: SearchResults) => ReactNode
}) {
  const [text, setText] = useState('')
  const [answer, setAnswer] = useState<{ q: string; results?: SearchResults }>()
  const q = text.trim()
  useEffect(() => {
    if (!q) return
    let current = true
    const timer = setTimeout(() => {
      searchAll({ data: { q, type } }).then(
        (results) => current && setAnswer({ q, results }),
        () => current && setAnswer({ q }),
      )
    }, TYPING_PAUSE_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [q, type])
  const known = answer?.q === q
  return (
    <>
      <SearchField
        value={text}
        onChange={setText}
        label={label}
        placeholder={placeholder}
        busy={Boolean(q) && !known}
        maxLength={100}
        className="min-h-14 text-lg"
      />
      {!q && idle}
      {q && known && !answer?.results && (
        <p role="status">{m.palette_failed()}</p>
      )}
      {q && answer?.results && children(answer.results)}
    </>
  )
}

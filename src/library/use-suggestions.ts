import { useEffect, useMemo, useState } from 'react'

import { getLocale } from '@/paraglide/runtime.js'
import { getNext } from '@/server/titles.functions'
import type { ListedTitle } from '@/server/tmdb/shared'
import { today } from './library'
import { seedsOf, suggest } from './suggest'
import type { Library } from './types'

/** The last answer, for coming back to a page. */
let last: { question: string; answers: ListedTitle[][] } | undefined

export function useSuggestions(library: Library) {
  // The library as the page found it, so that nothing moves away under the pointer.
  const [start] = useState(library)
  const seeds = useMemo(() => seedsOf(start), [start])
  const question = [getLocale(), ...seeds.map(({ title }) => title.key)].join()
  const [answers, setAnswers] = useState(() =>
    last?.question === question ? last.answers : undefined,
  )
  const [failed, setFailed] = useState(false)
  const isMissing = seeds.length > 0 && !answers && !failed
  useEffect(() => {
    if (!isMissing) return
    let current = true
    const data = seeds.map(({ title: { kind, id } }) => ({ kind, id }))
    getNext({ data }).then(
      (answers) => {
        last = { question, answers }
        if (current) setAnswers(answers)
      },
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [isMissing, seeds, question])
  const suggestions = useMemo(
    () => answers && suggest(start, seeds, answers, today()),
    [start, seeds, answers],
  )
  return {
    seeds,
    /** Undefined until they are there. */
    suggestions,
    failed,
    retry: () => setFailed(false),
  }
}

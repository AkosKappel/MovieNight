import { useEffect, useRef, useState } from 'react'

const AHEAD = '1200px'

/** The first entries of a long list, and more of them while its end comes near. */
export function useGrowing<T>(items: T[], step: number) {
  const [count, setCount] = useState(step)
  const end = useRef<HTMLDivElement>(null)
  const more = items.length > count
  // biome-ignore lint/correctness/useExhaustiveDependencies: a longer list moves the end, which has to be looked at again
  useEffect(() => {
    if (!more || !end.current) return
    const observer = new IntersectionObserver(
      // As in endless-grid.tsx, only the last change holds.
      (entries) =>
        entries.at(-1)?.isIntersecting && setCount((current) => current + step),
      { rootMargin: `${AHEAD} 0px` },
    )
    observer.observe(end.current)
    return () => observer.disconnect()
  }, [more, count, step])
  return { shown: items.slice(0, count), end: <div ref={end} /> }
}

import { useEffect, useRef } from 'react'

import { dismiss, useNotice } from '@/library/notices'
import { m } from '@/paraglide/messages.js'

const SHOWN_MS = 8_000

/** The last change, with a way to take it back. */
export function Notices() {
  const notice = useNotice()
  const held = useRef(false)

  useEffect(() => {
    if (!notice) {
      // Undo vanishes with the focus still on it, which no blur reports.
      held.current = false
      return
    }
    const timer = setInterval(() => {
      if (!held.current) dismiss()
    }, SHOWN_MS)
    return () => clearInterval(timer)
  }, [notice])

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--bar)+1rem)] z-30 grid justify-items-center px-4"
      onPointerEnter={() => {
        held.current = true
      }}
      onPointerLeave={() => {
        held.current = false
      }}
      onFocus={() => {
        held.current = true
      }}
      onBlur={() => {
        held.current = false
      }}
    >
      {notice && (
        <p className="pointer-events-auto flex min-h-14 max-w-full items-center gap-4 rounded-button bg-ground-ink py-1.5 pr-2 pl-5 font-bold text-ground shadow-2xl ring-1 ring-ground/20">
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {notice.message}
          </span>
          {notice.undo && (
            <button
              type="button"
              className="min-h-11 rounded-xl bg-ground px-4 text-ground-ink"
              onClick={async () => {
                await notice.undo?.()
                dismiss()
              }}
            >
              {m.undo()}
            </button>
          )}
        </p>
      )}
    </div>
  )
}

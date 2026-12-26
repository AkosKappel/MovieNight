import { X } from 'lucide-react'
import type { ReactNode, RefObject } from 'react'

import { m } from '@/paraglide/messages.js'

/** On a phone it comes from the bottom of the screen. Closes with Escape and a click beside it. */
export function Modal({
  ref,
  title,
  onClose,
  className = 'sm:w-[min(30rem,calc(100vw-2rem))]',
  children,
}: {
  ref: RefObject<HTMLDialogElement | null>
  title: string
  onClose?: () => void
  className?: string
  children: ReactNode
}) {
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape does the same
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={({ target, currentTarget }) =>
        target === currentTarget && currentTarget.close()
      }
      className={`modal m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-panel bg-ground text-ground-ink shadow-2xl sm:m-auto sm:max-h-[86dvh] sm:rounded-panel ${className}`}
    >
      <div className="grid grid-cols-1 gap-5 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="pt-1.5 text-[clamp(1.75rem,3vw,2.25rem)]">{title}</h2>
          <button
            type="button"
            aria-label={m.close()}
            onClick={() => ref.current?.close()}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-chip duration-150 hover:bg-ground-ink hover:text-ground motion-safe:transition-colors"
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

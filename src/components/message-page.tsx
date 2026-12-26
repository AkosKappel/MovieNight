import { Link, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'

const button =
  'inline-flex min-h-14 items-center rounded-button bg-ground-ink px-6 font-bold text-ground'

function MessagePage({
  title,
  text,
  action,
}: {
  title: string
  text: string
  action: ReactNode
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 content-center justify-items-start gap-6 gutter py-16 outline-none"
      >
        <h1 className="max-w-[12ch] text-[clamp(3rem,9vw,8rem)] leading-[0.88] tracking-[-0.055em]">
          {title}
        </h1>
        <p className="max-w-[48ch] text-lg">{text}</p>
        {action}
      </main>
      <SiteFooter />
    </div>
  )
}

export function NotFoundPage() {
  return (
    <MessagePage
      title="Nothing on this screen"
      text="The address is wrong, or the film is no longer listed."
      action={
        <Link to="/" className={button}>
          Back to the start
        </Link>
      }
    />
  )
}

export function ErrorPage() {
  const router = useRouter()
  return (
    <MessagePage
      title="The reel got stuck"
      text="The film data did not arrive. This usually passes within a minute."
      action={
        <button
          type="button"
          className={button}
          onClick={() => router.invalidate()}
        >
          Try again
        </button>
      }
    />
  )
}

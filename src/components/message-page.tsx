import { Link, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { useOnline } from '@/lib/offline'
import { m } from '@/paraglide/messages.js'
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
      title={m.not_found_title()}
      text={m.not_found_text()}
      action={
        <Link to="/" className={button}>
          {m.not_found_action()}
        </Link>
      }
    />
  )
}

/** Plain links, because the page can also be shown without scripts. */
export function OfflinePage() {
  return (
    <MessagePage
      title={m.offline_title()}
      text={m.offline_text()}
      action={
        <a href="/library" className={button}>
          {m.offline_action()}
        </a>
      }
    />
  )
}

export function ErrorPage() {
  const router = useRouter()
  if (!useOnline()) return <OfflinePage />
  return (
    <MessagePage
      title={m.error_title()}
      text={m.error_text()}
      action={
        <button
          type="button"
          className={button}
          onClick={() => router.invalidate()}
        >
          {m.try_again()}
        </button>
      }
    />
  )
}

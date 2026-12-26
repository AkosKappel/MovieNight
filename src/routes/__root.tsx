import {
  createRootRoute,
  HeadContent,
  ScriptOnce,
  Scripts,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { Notices } from '@/components/notices'
import { posterColoursScript } from '@/lib/poster-colours'
import { themeScript } from '@/lib/theme'
import { m } from '@/paraglide/messages.js'
import { getLocale } from '@/paraglide/runtime.js'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1, viewport-fit=cover',
      },
      { title: 'Movie Night' },
      {
        name: 'description',
        content: m.site_description(),
      },
      { property: 'og:site_name', content: 'Movie Night' },
      { property: 'og:type', content: 'website' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: ReactNode }) {
  return (
    // The theme script sets `data-theme` before React starts.
    <html lang={getLocale()} suppressHydrationWarning>
      <head>
        <HeadContent />
        <ScriptOnce>{themeScript}</ScriptOnce>
      </head>
      <body>
        <a
          href="#main"
          className="sr-only rounded-button bg-ground-ink px-6 py-4 font-bold text-ground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-10"
        >
          {m.skip_to_content()}
        </a>
        {children}
        <Notices />
        <ScriptOnce>{posterColoursScript}</ScriptOnce>
        <Scripts />
      </body>
    </html>
  )
}

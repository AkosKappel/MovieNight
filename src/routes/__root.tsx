import {
  createRootRoute,
  HeadContent,
  ScriptOnce,
  Scripts,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { posterColoursScript } from '@/lib/poster-colours'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Movie Night' },
      {
        name: 'description',
        content:
          'Films and TV shows in the colours of their posters: what is on, who made it and where to watch it.',
      },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only rounded-button bg-ground-ink px-6 py-4 font-bold text-ground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-10"
        >
          Skip to content
        </a>
        {children}
        <ScriptOnce>{posterColoursScript}</ScriptOnce>
        <Scripts />
      </body>
    </html>
  )
}

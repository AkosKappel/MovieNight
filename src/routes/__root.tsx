import latinExt from '@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-ext-wght-normal.woff2?url'
import latin from '@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2?url'
import {
  createRootRoute,
  HeadContent,
  ScriptOnce,
  Scripts,
} from '@tanstack/react-router'
import { type ReactNode, useEffect } from 'react'

import { Notices } from '@/components/notices'
import { PaletteHost } from '@/components/palette-host'
import { Progress } from '@/components/progress'
import { SITE_URL } from '@/lib/head'
import { setUpOffline } from '@/lib/offline'
import { posterColoursScript } from '@/lib/poster-colours'
import { contentSecurityPolicy } from '@/lib/security-headers'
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
      { property: 'og:image', content: `${SITE_URL}/preview.png` },
      { name: 'twitter:card', content: 'summary_large_image' },
      {
        name: 'theme-color',
        content: '#ffffff',
        media: '(prefers-color-scheme: light)',
      },
      {
        name: 'theme-color',
        content: '#161316',
        media: '(prefers-color-scheme: dark)',
      },
    ],
    links: [
      // Else the browser learns of the font only from the style sheet, and text jumps.
      ...(getLocale() === 'en' ? [latin] : [latin, latinExt]).map((href) => ({
        ...{ rel: 'preload', as: 'font', type: 'font/woff2', href },
        crossOrigin: 'anonymous' as const,
      })),
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
    ],
  }),
  // Not in development, where Vite's own scripts carry no nonce.
  headers: ({ ssr }) =>
    import.meta.env.PROD && ssr?.nonce
      ? { 'Content-Security-Policy': contentSecurityPolicy(ssr.nonce) }
      : undefined,
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: ReactNode }) {
  useEffect(setUpOffline, [])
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
          className="sr-only rounded-button bg-ground-ink px-6 py-4 font-bold text-ground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          {m.skip_to_content()}
        </a>
        {children}
        <Notices />
        <Progress />
        <PaletteHost />
        <ScriptOnce>{posterColoursScript}</ScriptOnce>
        <Scripts />
      </body>
    </html>
  )
}

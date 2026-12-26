import { createFileRoute } from '@tanstack/react-router'

import { OfflinePage } from '@/components/message-page'
import { pageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'

/** The service worker keeps this page for addresses it cannot reach. */
export const Route = createFileRoute('/offline')({
  head: () => pageHead(m.offline_title()),
  component: OfflinePage,
})

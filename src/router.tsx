import './lib/zod'

import { createRouter } from '@tanstack/react-router'

import { createIsomorphicFn } from '@tanstack/react-start'

import { ErrorPage, NotFoundPage } from './components/message-page'
import { PagePending } from './components/page-pending'
import { routeTree } from './routeTree.gen'

// A fresh one for every page the server renders, see security-headers.ts.
const ssrOptions = createIsomorphicFn().server(() => ({
  nonce: btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
  ),
}))

export function getRouter() {
  return createRouter({
    routeTree,
    ssr: ssrOptions(),
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultStaleTime: 5 * 60 * 1000,
    // Only between pages: a transition would swallow clicks while filters or search change.
    defaultViewTransition: {
      types: ({ pathChanged }) => (pathChanged ? ['page'] : false),
    },
    defaultNotFoundComponent: NotFoundPage,
    defaultErrorComponent: ErrorPage,
    defaultPendingComponent: PagePending,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}

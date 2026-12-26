import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'

import { getRouter } from './router'

test('the home page renders', async () => {
  const router = getRouter()
  router.update({ history: createMemoryHistory({ initialEntries: ['/'] }) })
  await router.load()

  expect(renderToString(<RouterProvider router={router} />)).toContain(
    'What are we watching tonight?',
  )
})

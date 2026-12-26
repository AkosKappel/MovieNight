import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'

import { getRouter } from './router'

async function render(path: string) {
  const router = getRouter()
  router.update({ history: createMemoryHistory({ initialEntries: [path] }) })
  await router.load()
  return renderToString(<RouterProvider router={router} />)
}

test('credits name the sources of the data', async () => {
  const html = await render('/credits')
  expect(html).toContain('not endorsed')
  expect(html).toContain('JustWatch')
})

test.each([
  '/no-such-page',
  '/film/abc',
  '/tv/0/credits',
  '/person/1.5',
  '/tv/1/season/x',
])('%s says that nothing is there', async (path) => {
  expect(await render(path)).toContain('Nothing on this screen')
})

import { expect, expectSound, test } from './test'

const pages = [
  '/',
  '/films',
  '/films?list=top-rated&genre=35',
  '/tv',
  '/film/1',
  '/film/1/credits',
  '/film/1/like',
  '/tv/1/like?but=%5B%22newer%22%5D',
  '/film/1/images',
  '/film/1/reviews',
  '/tv/1',
  '/tv/1/season/1',
  '/tv/1/season/1/episode/1',
  '/collection/1',
  '/collection/1/marathon',
  '/marathon',
  '/compare',
  '/compare?a=film-1&b=film-2',
  '/compare?a=person-1&b=person-2',
  '/person/1',
  '/people',
  '/search',
  '/search?q=light',
  '/search?q=nothing-has-this-name',
  '/tonight',
  '/tonight?plan=show',
  '/room',
  '/degrees',
  '/guess',
  '/library',
  '/library/for-you',
  '/library/coming',
  '/library/seen',
  '/library/favourites',
  '/library/collections',
  '/library/statistics',
  '/library/world',
  '/library/year',
  '/library/data',
  '/settings',
  '/credits',
  '/offline',
]

// Storing the offline pages would keep the network busy; library.spec.ts covers them.
test.use({ serviceWorkers: 'block' })

for (const path of pages) {
  test(path, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      await expectSound(page)
    }
  })
}

test('narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  for (const path of [
    '/',
    '/films',
    '/library/favourites',
    '/film/1',
    '/tv/1',
    '/tonight',
    '/guess',
    '/library',
    '/library/world',
    '/film/1/like',
    '/compare?a=film-1&b=film-2',
    '/collection/1/marathon',
  ]) {
    await page.goto(path)
    await expectSound(page)
  }
})

test('unknown addresses lead back', async ({ page, consoleErrors }) => {
  const response = await page.goto('/film/99999')
  expect(response?.status()).toBe(404)
  await page.getByRole('link', { name: 'Back to the start' }).click()
  await expect(page).toHaveURL('/')
  // The browser reports the 404 itself.
  consoleErrors.length = 0
})

test('three languages', async ({ page }) => {
  await page.goto('/settings')
  await page.getByRole('main').getByText('Slovenčina').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nastavenia')
  await page.getByRole('main').getByText('Magyar').click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'hu')
})

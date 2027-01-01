import type { Page } from '@playwright/test'

import { expect, expectSound, test } from './test'

const yours = (page: Page) => page.getByRole('group', { name: 'Your library' })

test('watchlist, diary and rating stay in the browser', async ({ page }) => {
  await page.goto('/film/1')
  await yours(page).getByRole('button', { name: 'Watchlist' }).click()
  await expect(page.getByText('is on your watchlist')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(
    yours(page).getByRole('button', { name: 'Watchlist' }),
  ).toHaveAttribute('aria-pressed', 'false')

  const top = () =>
    page
      .locator('main [data-art]')
      .first()
      .evaluate((art) => Math.round(art.getBoundingClientRect().top + scrollY))
  const before = await top()
  await yours(page).getByRole('button', { name: 'Seen' }).click()
  await expect(page.getByRole('group', { name: 'Your rating' })).toBeVisible()
  // What unfolds below must not push the poster.
  expect(await top()).toBe(before)
  await page
    .getByRole('group', { name: 'Your rating' })
    .getByText('8', { exact: true })
    .click()
  await expect(page.getByText('Rated 8 of 10')).toBeVisible()
  await expectSound(page)

  // Also after the "Undo" above, messages go by themselves.
  await expect(page.getByText('Rated 8 of 10')).toBeHidden({ timeout: 10_000 })
  // On a phone, where the calendar reaches over the bar at the bottom.
  const seenOn = page.getByRole('button', { name: /^Seen on/ })
  await seenOn.evaluate((button) =>
    scrollBy(0, button.getBoundingClientRect().top - 386),
  )
  await seenOn.click()
  await expectSound(page)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /^Seen on/ }).click()
  await page.getByRole('button', { name: 'Previous year' }).click()
  await page.getByRole('button', { name: /^15 / }).click()
  await expect(page.getByText('Diary updated')).toBeVisible()
  await expect(
    page.getByRole('button', { name: /^Seen on: 15 / }),
  ).toBeVisible()

  await yours(page).getByRole('button', { name: 'Add to a collection' }).click()
  const collections = page.getByRole('dialog', { name: 'Collections' })
  await collections.getByRole('textbox').fill('Rainy Sundays')
  await collections.getByRole('button', { name: 'Create' }).click()
  await expect(collections.getByText('Rainy Sundays')).toBeVisible()
  await expectSound(page)
  await collections.getByRole('button', { name: 'Close' }).click()
  await expect(
    yours(page).getByRole('button', { name: 'In 1 collection' }),
  ).toBeVisible()

  await page.goto('/library/seen')
  await expect(page.getByText('The Lighthouse Timetable').first()).toBeVisible()
  await expectSound(page)
  await page.goto('/library/statistics')
  await expect(page.getByText('your average rating')).toBeVisible()
  await expectSound(page)
})

test('favourites and followed people gather on a page', async ({ page }) => {
  await page.goto('/film/1')
  await yours(page).getByRole('button', { name: 'Favourite' }).click()
  await expect(page.getByText('is one of your favourites')).toBeVisible()
  await page.goto('/person/1')
  const follow = yours(page).getByRole('button', { name: 'Follow' })
  await follow.click()
  await expect(follow).toHaveAttribute('aria-pressed', 'true')
  await expectSound(page)

  await page.goto('/library/favourites')
  const main = page.getByRole('main')
  await expect(
    main.getByRole('link', { name: 'The Lighthouse Timetable' }),
  ).toBeVisible()
  await expectSound(page)
  await main.getByRole('link', { name: 'Ilse Marlow' }).click()
  await follow.click()
  await expect(page.getByText('You no longer follow')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(follow).toHaveAttribute('aria-pressed', 'true')
})

test('new films of followed people are coming up', async ({ page }) => {
  for (const id of [2, 1]) {
    await page.goto(`/person/${id}`)
    await yours(page).getByRole('button', { name: 'Follow' }).click()
    await expect(page.getByText('New films appear in Coming up')).toBeVisible()
  }
  await page.goto('/library/coming')
  const film = page
    .getByRole('region', { name: 'February 2099' })
    .getByRole('link')
  await expect(film).toHaveCount(1)
  await expect(film).toContainText(/You follow Ilse Marlow, \w+/)
  await expectSound(page)

  // On the watchlist it stays, with the date of the visitor's country.
  await film.click()
  await expect(page).toHaveURL('/film/16')
})

test('the watchlist narrows down by genre and service', async ({ page }) => {
  // Film 4 is on no service.
  for (const id of [1, 2, 4]) {
    await page.goto(`/film/${id}`)
    await yours(page).getByRole('button', { name: 'Watchlist' }).click()
    await expect(page.getByText('is on your watchlist')).toBeVisible()
  }
  await page.goto('/library')
  const count = page.getByRole('main').getByRole('status')
  await expect(count).toContainText('3 titles')
  await page.getByRole('link', { name: 'Choose my services' }).click()
  await page.getByText('Filmhaus', { exact: true }).click()
  await expect(page.getByText('Saved in this browser')).toBeVisible()

  await page.goto('/library')
  await page.getByRole('combobox', { name: 'Service' }).click()
  await page.getByRole('option', { name: 'My services' }).click()
  await expect(count).toContainText('2 titles')
  await expectSound(page)
  await page.getByRole('combobox', { name: 'Genre' }).click()
  await page.getByRole('option', { name: 'Comedy' }).click()
  await page.keyboard.press('Escape')
  await expect(count).toContainText('1 title,')
  await expectSound(page)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(count).toContainText('3 titles')
})

test('the library opens without a connection', async ({
  page,
  context,
  consoleErrors,
}) => {
  await page.goto('/film/1')
  // Without a library its pages are not worth the server's time.
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForTimeout(1000)
  expect(await page.evaluate(() => caches.has('kept'))).toBe(false)

  await yours(page).getByRole('button', { name: 'Watchlist' }).click()
  await page.waitForFunction(() => localStorage.getItem('movienight-offline'))

  await context.setOffline(true)
  await page.goto('/library')
  await expect(page.getByText('The Lighthouse Timetable').first()).toBeVisible()
  await page.goto('/film/2')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'You are offline',
  )
  await page.getByRole('link', { name: 'Open my library' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Watchlist')
  // Every failed request is reported.
  consoleErrors.length = 0
})

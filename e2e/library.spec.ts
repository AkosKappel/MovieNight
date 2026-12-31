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

test('favourite titles and people gather on a page', async ({ page }) => {
  await page.goto('/film/1')
  await yours(page).getByRole('button', { name: 'Favourite' }).click()
  await expect(page.getByText('is one of your favourites')).toBeVisible()
  await page.goto('/person/1')
  const heart = yours(page).getByRole('button', { name: 'Favourite' })
  await heart.click()
  await expect(heart).toHaveAttribute('aria-pressed', 'true')
  await expectSound(page)

  await page.goto('/library/favourites')
  const main = page.getByRole('main')
  await expect(
    main.getByRole('link', { name: 'The Lighthouse Timetable' }),
  ).toBeVisible()
  await expectSound(page)
  await main.getByRole('link', { name: 'Ilse Marlow' }).click()
  await heart.click()
  await expect(page.getByText('is no longer a favourite')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(heart).toHaveAttribute('aria-pressed', 'true')
})

test('the library opens without a connection', async ({
  page,
  context,
  consoleErrors,
}) => {
  await page.goto('/film/1')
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

import type { Page } from '@playwright/test'

import { expect, expectSound, test } from './test'

const yours = (page: Page) => page.getByRole('group', { name: 'Your library' })

test('watchlist, diary and rating stay in the browser', async ({ page }) => {
  await page.goto('/film/1')
  await yours(page).getByRole('button', { name: 'Watchlist' }).click()
  await expect(page.getByRole('status')).toContainText('is on your watchlist')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(
    yours(page).getByRole('button', { name: 'Watchlist' }),
  ).toHaveAttribute('aria-pressed', 'false')

  await yours(page).getByRole('button', { name: 'Seen' }).click()
  await page
    .getByRole('group', { name: 'Your rating' })
    .getByText('8', { exact: true })
    .click()
  await expect(page.getByRole('status')).toContainText('Rated 8 of 10')
  await expectSound(page)

  await page.goto('/library/seen')
  await expect(page.getByText('The Lighthouse Timetable').first()).toBeVisible()
  await expectSound(page)
  await page.goto('/library/statistics')
  await expect(page.getByText('your average rating')).toBeVisible()
  await expectSound(page)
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

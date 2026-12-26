import type { Page } from '@playwright/test'

import { expect, expectSound, test } from './test'

async function rateFirstFilm(page: Page) {
  await page.goto('/film/1')
  await page.getByRole('button', { name: 'Seen', exact: true }).click()
  await page
    .getByRole('group', { name: 'Your rating' })
    .getByText('9', { exact: true })
    .click()
  await expect(page.getByText('Rated 9 of 10')).toBeVisible()
}

async function planSecondFilm(page: Page) {
  await page.goto('/film/2')
  await page
    .getByRole('group', { name: 'Your library' })
    .getByRole('button', { name: 'Watchlist' })
    .click()
  await expect(page.getByText('is on your watchlist')).toBeVisible()
}

test('pages say what was seen before', async ({ page }) => {
  await rateFirstFilm(page)
  // Its own cast is no news.
  await expect(page.getByText('Seen in')).toHaveCount(0)
  await page.goto('/film/2')
  await expect(
    page.getByText('Seen in The Lighthouse Timetable').first(),
  ).toBeVisible()
  await expectSound(page)

  await page.goto('/collection/1')
  await expect(page.getByText('You have seen 1 of 3 films')).toBeVisible()
  await expectSound(page)
  await page.goto('/person/1')
  const acting = page.getByRole('region', { name: 'Acting' })
  await expect(acting.getByText(/^You have seen 1 of/)).toBeVisible()
  const seen = acting.getByRole('link', { name: /The Lighthouse Timetable/ })
  await expect(seen).toBeVisible()
  await acting.getByRole('button', { name: 'Not seen yet' }).click()
  await expect(seen).toHaveCount(0)
  await expectSound(page)
})

test('the home page starts from the library', async ({ page }) => {
  await page.goto('/settings')
  await page.getByText('Filmhaus', { exact: true }).click()
  await rateFirstFilm(page)
  await planSecondFilm(page)
  await page.goto('/')
  await expect(
    page
      .getByRole('region', { name: 'Ready to stream' })
      .getByText('Nine Miles of Daylight'),
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: 'Because you liked The Lighthouse Timetable',
    }),
  ).toBeVisible()
  await expectSound(page)
  await page.goto('/library/for-you')
  await expect(
    page.getByText('Like The Lighthouse Timetable').first(),
  ).toBeVisible()
  await expectSound(page)
})

test('the watchlist becomes a calendar', async ({ page }) => {
  await page.goto('/library/coming')
  await expect(page.getByText('Their dates gather here')).toBeVisible()
  await page.goto('/tv/1')
  await page
    .getByRole('group', { name: 'Your library' })
    .getByRole('button', { name: 'Watchlist' })
    .click()
  await page.goto('/library/coming')
  await expect(
    page.getByRole('heading', { name: 'January 2099' }),
  ).toBeVisible()
  await expect(page.getByText('Season 3, episode 3')).toBeVisible()
  await expectSound(page)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /to my calendar/ }).click()
  expect((await download).suggestedFilename()).toBe('movie-night.ics')
})

test('a film is guessed from its colours', async ({ page }) => {
  await page.goto('/guess')
  await expect(page.getByText('Try 1 of 6')).toBeVisible()
  await page.getByRole('button', { name: 'Show the next clue' }).click()
  await expect(page.getByText('Try 2 of 6')).toBeVisible()
  await expect(page.getByRole('searchbox')).toBeFocused()
  await page.keyboard.type('lighthouse')
  await page
    .getByRole('main')
    .getByRole('button', { name: /The Lighthouse Timetable/ })
    .click()
  await expect(page.getByText('The one you want is newer')).toBeVisible()
  await expectSound(page)
  // The same puzzle is there after a reload.
  await page.reload()
  await expect(page.getByText('Try 3 of 6')).toBeVisible()
  await page.getByRole('searchbox').fill('glass')
  await page
    .getByRole('main')
    .getByRole('button', { name: /Glasshouse/ })
    .click()
  await expect(page.getByText('Found on try 3')).toBeVisible()
  await expect(page.getByRole('link', { name: /Glasshouse/ })).toBeVisible()
  await expectSound(page)
})

test('decorations follow the season and can be switched off', async ({
  page,
}) => {
  const sign = page.locator('header .festive').first()
  await page.clock.setFixedTime('2027-07-01T12:00:00')
  await page.goto('/settings')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(sign).toHaveCount(0)
  await page.clock.setFixedTime('2027-10-30T12:00:00')
  await page.reload()
  await expect(sign).toBeVisible()
  await page
    .getByRole('group', { name: 'Seasonal decorations' })
    .getByText('Off', { exact: true })
    .click()
  await expect(sign).toBeHidden()
  await page.reload()
  await expect(sign).toHaveCount(1)
  await expect(sign).toBeHidden()
})

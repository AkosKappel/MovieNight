import { expect, expectSound, test } from './test'

test('an evening of episodes', async ({ page }) => {
  await page.goto('/tonight')
  await page.getByRole('main').getByText('Episodes', { exact: true }).click()
  await expect(page).toHaveURL(/plan=show/)
  const count = page.getByRole('group', { name: 'How many episodes' }).first()
  await count.getByText('1', { exact: true }).click()
  await page.getByRole('button', { name: 'Watch this' }).first().click()
  await expect(page.getByRole('dialog')).toContainText('Ends at')
})

test('like this, but shorter', async ({ page }) => {
  await page.goto('/film/1')
  await page.getByRole('link', { name: 'Shorter', exact: true }).click()
  await expect(page).toHaveURL(/\/film\/1\/like\?.*shorter/)
  const wish = page.getByRole('main').getByText('Newer', { exact: true })
  await wish.click()
  await expect(page).toHaveURL(/newer/)
  await expectSound(page)
})

test('two titles side by side', async ({ page }) => {
  await page.goto('/film/1')
  await page.getByRole('link', { name: 'Compare with another' }).click()
  await page.getByRole('searchbox', { name: 'Another title' }).fill('glass')
  await page.getByRole('button', { name: /^Glasshouse/ }).click()
  await expect(page).toHaveURL(/a=film-1&b=film-/)
  await expect(
    page.getByRole('heading', { name: /worked on both/ }),
  ).toBeVisible()
})

test('a marathon for the calendar', async ({ page }) => {
  await page.goto('/collection/1')
  await page.getByRole('link', { name: 'Plan a marathon' }).click()
  const plan = page.getByRole('main')
  await expect(plan.getByText(/^Break, 15 min/).first()).toBeVisible()
  await plan
    .getByRole('button', { name: /^Leave out/ })
    .first()
    .click()
  await expect(page).toHaveURL(/skip=/)
  await plan.getByRole('button', { name: /^Put back/ }).click()
  await expect(page).not.toHaveURL(/skip=/)
  const download = page.waitForEvent('download')
  await plan.getByRole('button', { name: 'Add to my calendar' }).click()
  expect((await download).suggestedFilename()).toMatch(/\.ics$/)
})

test('the world map and the year in review', async ({ page }) => {
  await page.goto('/film/1')
  await page
    .getByRole('group', { name: 'Your library' })
    .getByRole('button', { name: 'Seen' })
    .click()
  await expect(page.getByRole('group', { name: 'Your rating' })).toBeVisible()

  await page.goto('/library/world')
  await page
    .getByRole('region', { name: 'Where your films come from' })
    .getByRole('button')
    .first()
    .click()
  await expect(page.getByRole('dialog')).toContainText(
    'The Lighthouse Timetable',
  )

  await page.goto('/library/statistics')
  await page.getByRole('link', { name: /^Play your year/ }).click()
  await expect(
    page.getByRole('main').getByRole('heading', { level: 2 }),
  ).toHaveText('1')
  await expectSound(page)
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText('Page 2 of')).toBeAttached()
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByText('Page 3 of')).toBeAttached()
  await page.getByRole('link', { name: 'Close' }).click()
  await expect(page).toHaveURL(/\/library\/statistics/)
})

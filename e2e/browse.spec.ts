import { expect, expectSound, test } from './test'

test.use({ serviceWorkers: 'block' })

test('a filter is found by typing and can be dropped again', async ({
  page,
}) => {
  await page.goto('/films')
  await page.getByRole('combobox', { name: 'Genre', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Filter' }).fill('com')
  await expect(page.getByRole('option')).toHaveCount(1)
  await expectSound(page)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/genre=35/)
  // Open for another genre until it is closed.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Comedy films',
  )
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Popular films',
  )
})

test('several genres are combined, and one can be left out', async ({
  page,
}) => {
  await page.goto('/films')
  const genre = page.getByRole('combobox', { name: 'Genre', exact: true })
  await genre.click()
  await page.getByRole('option', { name: 'Comedy' }).click()
  await page.getByRole('option', { name: 'Horror' }).click()
  await expect(page).toHaveURL(/genre=%5B27%2C35%5D/)
  await expectSound(page)
  // Two are named, the rest are counted.
  await page.getByRole('option', { name: 'Drama' }).click()
  await expect(genre).toHaveText('Comedy, Drama +1 more')
  await page.getByRole('option', { name: 'Drama' }).click()
  await page.keyboard.press('Escape')
  await expect(genre).toHaveText('Comedy, Horror')

  // What is left out is no longer wanted.
  await page.getByRole('combobox', { name: 'Without genre' }).click()
  await page
    .getByRole('listbox', { name: 'Without genre' })
    // The first list can still be closing.
    .getByRole('option', { name: 'Horror' })
    .click()
  await page.keyboard.press('Escape')
  await expect(genre).toHaveText('Comedy')
  await expect(page).toHaveURL(/genre=35&without=%5B27%5D/)
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page).toHaveURL('/films')
})

test('years are chosen by decade or one by one', async ({ page }) => {
  await page.goto('/films')
  const years = page.getByRole('button', { name: /^Years:/ })
  await years.click()
  await expectSound(page)
  await page.getByRole('button', { name: '1990s' }).click()
  await expect(page).toHaveURL(/from=1990&to=1999/)
  await expect(years).toHaveText('Years: 1990s')
  await years.click()
  // The wrong way round, which is put right.
  await page.getByLabel('From', { exact: true }).fill('2024')
  await page.getByLabel('To', { exact: true }).fill('2021')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/from=2021&to=2024/)
  await expect(years).toHaveText('Years: 2021 – 2024')
})

test('what is trending has no filters, only a period', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'All trending films' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Trending films',
  )
  await expect(page.getByRole('combobox', { name: 'Genre' })).toHaveCount(0)
  await page.getByRole('combobox', { name: 'Period' }).click()
  await page.getByRole('option', { name: 'Today' }).click()
  await expect(page).toHaveURL(/when=day/)
  await expectSound(page)
})

test('a list goes on by itself and returns to its place', async ({ page }) => {
  await page.goto('/films')
  const cards = page.locator('main li[aria-posinset]')
  await expect(cards.first()).toBeVisible()
  const total = Number(await cards.first().getAttribute('aria-setsize'))
  const last = page.locator(`main li[aria-posinset="${total}"]`)
  await expect(async () => {
    await page.mouse.wheel(0, 3000)
    await expect(page.getByText('That is everything.')).toBeVisible({
      timeout: 300,
    })
  }).toPass({ intervals: [100] })
  // Only the rows near the screen exist.
  expect(await cards.count()).toBeLessThan(total)

  // Brings it into the middle of the screen, as a click would.
  await last.getByRole('link').hover()
  const place = await page.evaluate(() => window.scrollY)
  await last.getByRole('link').click()
  await expect(
    page.getByRole('button', { name: 'Watch this tonight' }),
  ).toBeVisible()
  await page.goBack()
  await expect(last).toBeInViewport()
  expect(
    Math.abs((await page.evaluate(() => window.scrollY)) - place),
  ).toBeLessThan(5)
})

test('a page that does not arrive can be asked for again', async ({
  page,
  consoleErrors,
}) => {
  // The list begins on the server, so only what follows is refused.
  await page.route('**/_serverFn/**', (route) => route.abort())
  await page.goto('/films')
  const failed = page.getByRole('alert')
  await expect(async () => {
    await page.mouse.wheel(0, 3000)
    await expect(failed).toBeVisible({ timeout: 300 })
  }).toPass()
  await expectSound(page)
  await page.unroute('**/_serverFn/**')
  await failed.getByRole('button', { name: 'Try again' }).click()
  await expect(failed).toBeHidden()
  await expect(page.locator('main li[aria-posinset="21"]')).toBeAttached()
  // The browser reports the refused requests itself.
  consoleErrors.length = 0
})

test('search answers while typing', async ({ page }) => {
  await page.goto('/search')
  await page.getByRole('searchbox').fill('light')
  await expect(page).toHaveURL(/q=light/)
  await page.getByRole('article').getByRole('link').click()
  await expect(page).toHaveURL(/\/(film|tv)\/\d+$/)
  await page.goto('/search')
  await page.getByRole('button', { name: 'light', exact: true }).click()
  await expect(page).toHaveURL(/q=light/)
})

test('a row moves with its arrows and by dragging', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'fingers scroll by themselves')
  await page.goto('/')
  const row = page.getByRole('region', { name: 'In cinemas, scrollable' })
  const place = () => row.evaluate((element) => element.scrollLeft)
  const next = row.locator('..').getByRole('button', { name: 'Next' })
  await next.click()
  await expect.poll(place).toBeGreaterThan(300)
  await row.locator('..').getByRole('button', { name: 'Previous' }).click()
  await expect.poll(place).toBe(0)

  const box = await row.boundingBox()
  if (!box) throw new Error('no row')
  await page.mouse.move(box.x + 700, box.y + 100)
  await page.mouse.down()
  await page.mouse.move(box.x + 300, box.y + 100, { steps: 8 })
  await page.mouse.up()
  await expect.poll(place).toBeGreaterThan(300)
  // A drag over a card does not open it.
  await expect(page).toHaveURL('/')
})

test('the last links of the footer can be clicked', async ({ page }) => {
  await page.goto('/credits')
  const footer = page.getByRole('contentinfo')
  await footer.getByRole('link', { name: 'Settings' }).click()
  await expect(page).toHaveURL('/settings')
  await footer.getByRole('link', { name: 'Credits' }).click()
  await expect(page).toHaveURL('/credits')
})

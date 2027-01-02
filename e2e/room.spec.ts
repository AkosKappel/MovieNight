import type { Page } from '@playwright/test'

import { expect, expectSound, test, watch } from './test'

const FILMS = 12

async function enter(page: Page, name: string) {
  await page.getByLabel('What is your name?').fill(name)
  await page.getByRole('button', { name: 'Go in' }).click()
}

const place = (page: Page, number: number) =>
  expect(page.getByText(`Film ${number} of ${FILMS}`)).toBeVisible()

/** Votes on the films from `from` to the last one and closes the vote. */
async function vote(page: Page, yes: number[], from = 1) {
  for (let film = from; film <= FILMS; film++) {
    await place(page, film)
    const name = yes.includes(film) ? 'Yes' : 'No'
    await page.getByRole('button', { name, exact: true }).click()
  }
  await page.getByRole('button', { name: 'I am done' }).click()
}

test('two phones agree on a film, though one drops out', async ({
  page: host,
  browser,
  contextOptions,
  consoleErrors,
}) => {
  // Two browsers, one after the other.
  test.slow()
  const context = await browser.newContext(contextOptions)
  const guest = await context.newPage()
  watch(guest, consoleErrors)

  await host.goto('/room')
  await host.getByRole('button', { name: 'Create a room' }).click()
  await host.waitForURL(/\/room\/[A-Z0-9]{6}$/)
  await enter(host, 'Ana')
  await guest.goto(host.url())
  await enter(guest, 'Boris')
  await expect(host.getByRole('main')).toContainText('Boris')
  await expectSound(host)

  await host.getByRole('button', { name: 'Start voting' }).click()
  await place(guest, 1)
  await expectSound(host)
  await vote(host, [2, 5])

  await guest.getByRole('button', { name: 'No', exact: true }).click()
  await place(guest, 2)
  await guest.goto('about:blank')
  await guest.goto(host.url())
  await place(guest, 2)
  await vote(guest, [5, 7], 2)

  await expect(host.getByRole('dialog')).toBeVisible()
  const film = await host.getByRole('dialog').getByRole('heading').innerText()
  await expect(guest.getByRole('dialog').getByRole('heading')).toHaveText(film)
  await context.close()
})

test('a room that does not exist says so', async ({ page }) => {
  await page.goto('/room/BBBBBB')
  await expect(page.getByRole('link', { name: 'Another room' })).toBeVisible()
  await expectSound(page)
})

test('a vote that nobody else will finish can be started over', async ({
  page: host,
  browser,
  contextOptions,
}) => {
  test.slow()
  const context = await browser.newContext(contextOptions)
  const guest = await context.newPage()
  await host.goto('/room')
  await host.getByRole('button', { name: 'Create a room' }).click()
  await host.waitForURL(/\/room\/[A-Z0-9]{6}$/)
  await enter(host, 'Ana')
  await guest.goto(host.url())
  await enter(guest, 'Boris')
  await host.getByRole('button', { name: 'Start voting' }).click()
  await place(guest, 1)
  await context.close()
  await vote(host, [2])
  await host
    .getByRole('button', { name: 'End this vote and start over' })
    .click()
  await expect(host.getByRole('button', { name: 'Start voting' })).toBeVisible()
})

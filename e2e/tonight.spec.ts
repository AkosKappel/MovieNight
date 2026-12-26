import { expect, expectSound, test } from './test'

test('from three suggestions to lights down', async ({ page }) => {
  await page.goto('/tonight')
  await expect(page.getByRole('button', { name: 'Watch this' })).toHaveCount(3)
  await page.getByRole('button', { name: 'Watch this' }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Ends at')
  await expectSound(page)
  await dialog.getByRole('button', { name: 'Lights on' }).click()
  await expect(dialog).toBeHidden()
})

test('a double bill has a timetable', async ({ page }) => {
  await page.goto('/film/1')
  await page.getByRole('link', { name: 'Double bill with this film' }).click()
  await expect(page.getByText('Break', { exact: true })).toBeVisible()
  await expectSound(page)
})

test('six degrees', async ({ page }) => {
  await page.goto('/degrees')
  await page.getByRole('button', { name: 'Glasshouse' }).click()
  await expect(
    page.getByRole('heading', { name: 'Who was in Glasshouse' }),
  ).toBeVisible()
  await expectSound(page)
  await page.getByRole('button', { name: 'One step back' }).click()
  await expect(page.getByRole('heading', { name: /^Films with/ })).toBeVisible()
})

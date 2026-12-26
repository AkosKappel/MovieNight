import { expect, expectSound, test } from './test'

test.use({ serviceWorkers: 'block' })

test('the palette opens pages, titles and settings', async ({ page }) => {
  await page.goto('/credits')
  const palette = page.getByRole('dialog', { name: 'Search and commands' })
  const open = async () => {
    // It fades out, and until then the last one would pass for the next.
    await expect(palette).toBeHidden()
    // The shortcut works once the script runs.
    await expect(async () => {
      await page.keyboard.press('Control+k')
      await expect(palette).toBeVisible({ timeout: 500 })
    }).toPass()
  }

  await open()
  await expectSound(page)
  await page.keyboard.type('statis')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/library/statistics')
  await expect(palette).toBeHidden()

  await open()
  await page.keyboard.type('dark')
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await open()
  await page.keyboard.type('glasshouse')
  await expect(palette.getByRole('option').first()).toContainText('Glasshouse')
  await expectSound(page)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/(film|tv)\/\d+$/)

  await open()
  await page.keyboard.press('Escape')
  await expect(palette).toBeHidden()
})

import AxeBuilder from '@axe-core/playwright'
import { test as base, expect, type Page } from '@playwright/test'

export { expect } from '@playwright/test'

/** Fails on any error in the console, such as a script the security policy refuses. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      watch(page, errors)
      await use(errors)
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

export function watch(page: Page, errors: string[]) {
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
}

/** Accessibility rules and no sideways scrolling. */
export async function expectSound(page: Page) {
  // Poster colours fade in once the poster is there; half-way the contrast is lower.
  await page.waitForLoadState('networkidle')
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        // Not those that go on for ever, or as far as someone scrolls.
        .filter(
          (one) =>
            one.timeline instanceof DocumentTimeline &&
            one.effect?.getComputedTiming().endTime !== Infinity,
        )
        .map((one) => one.finished),
    ),
  )
  // Axe does not know that an open popup lies above the bar at the bottom.
  await page.addStyleTag({
    content:
      ':root:has([popover="auto"]:popover-open) .bottom-nav { visibility: hidden }',
  })
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(
    violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map(({ target, any }) => [target, any[0]?.message]),
    })),
  ).toEqual([])
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0)
}

import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts: unit tests run in Node, without the Workers runtime.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ['src/**/*.test.{ts,tsx}'], maxWorkers: 3 },
})

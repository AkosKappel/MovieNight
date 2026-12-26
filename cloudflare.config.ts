import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'movienight',
    compatibilityDate: '2026-12-25',
    entrypoint: '@tanstack/react-start/server-entry',
    observability: {
      enabled: true,
    },
  },
})

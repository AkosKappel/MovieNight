import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'movienight',
    compatibilityDate: '2026-12-25',
    entrypoint: '@tanstack/react-start/server-entry',
    env: {
      TMDB_ACCESS_TOKEN: bindings.secret(),
    },
    observability: {
      enabled: true,
    },
  },
})

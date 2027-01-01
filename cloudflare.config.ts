import { bindings, defineConfig, exports } from 'cf/config'

import * as entrypoint from './src/server.ts' with { type: 'cf-worker' }

export default defineConfig({
  worker: {
    name: 'movienight',
    compatibilityDate: '2026-12-25',
    entrypoint,
    domains: ['movienight.akoskappel.dev'],
    exports: {
      Room: exports.durableObject({ storage: 'sqlite' }),
    },
    env: {
      TMDB_ACCESS_TOKEN: bindings.secret(),
      ROOM_CREATION: bindings.rateLimit({
        namespace: '1001',
        simple: { limit: 10, period: 60 },
      }),
      // Pages and connections together; one home may be behind one address.
      ROOM_ENTRY: bindings.rateLimit({
        namespace: '1002',
        simple: { limit: 120, period: 60 },
      }),
      // The command palette searches while the visitor types.
      SEARCH: bindings.rateLimit({
        namespace: '1003',
        simple: { limit: 120, period: 60 },
      }),
      // Each call of the Letterboxd import is ten searches at TMDB.
      IMPORT: bindings.rateLimit({
        namespace: '1004',
        simple: { limit: 60, period: 60 },
      }),
      // Answers that cost up to 50 questions to TMDB: marathons, picks, the library's facts.
      LOOKUP: bindings.rateLimit({
        namespace: '1005',
        simple: { limit: 120, period: 60 },
      }),
    },
    observability: {
      enabled: true,
    },
  },
})

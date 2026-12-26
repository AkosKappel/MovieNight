import handler, { createServerEntry } from '@tanstack/react-start/server-entry'

import { paraglideMiddleware } from '@/paraglide/server.js'

// Every request runs in its language, so pages rendered here match the browser.
export default createServerEntry({
  fetch: (request, options) =>
    paraglideMiddleware(request, () => handler.fetch(request, options)),
})

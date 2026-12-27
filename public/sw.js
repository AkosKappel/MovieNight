// Opens the library without a connection, and pages that were visited before.
// With a connection, pages and data always come from the network.

/** The library's pages, stored by `prepare`. */
const KEPT = 'kept'
const PAGES = 'pages'
const DATA = 'data'
const ASSETS = 'assets'
const IMAGES = 'images'
const LIMITS = { [PAGES]: 40, [DATA]: 150, [ASSETS]: 200, [IMAGES]: 400 }

const OFFLINE = '/offline'
const IMAGE_ORIGIN = 'https://image.tmdb.org'

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim()),
)

// Sent by src/lib/offline.ts once for every new version and language.
self.addEventListener('message', (event) => {
  const { pages, assets } = event.data
  event.waitUntil(
    prepare(pages, assets).then(
      () => event.ports[0].postMessage('ready'),
      // The next visit tries again.
      () => {},
    ),
  )
})

async function prepare(pages, assets) {
  const kept = await caches.open(KEPT)
  const found = new Set(assets)
  for (const page of pages) {
    const answer = await fetch(page)
    if (!answer.ok) throw new Error(page)
    const html = await answer.clone().text()
    for (const [asset] of html.matchAll(/\/assets\/[\w.-]+\.(js|css|woff2)/g)) {
      found.add(asset)
    }
    await kept.put(
      page,
      page === OFFLINE ? withoutScripts(answer, html) : answer,
    )
  }
  const cache = await caches.open(ASSETS)
  await Promise.all(
    [...found].map(async (asset) => {
      const known = await cache.match(asset)
      if (!known) return cache.add(asset)
      // Becomes the newest again, else `store` drops it first.
      await cache.delete(asset)
      await cache.put(asset, known)
    }),
  )
}

// Shown at any address, where the app would try to draw that address's page.
const withoutScripts = (answer, html) =>
  new Response(html.replace(/<script[\s\S]*?<\/script>/g, ''), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy':
        answer.headers.get('Content-Security-Policy') ?? '',
    },
  })

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (request.mode === 'navigate') {
    event.respondWith(page(event, url))
  } else if (url.origin === IMAGE_ORIGIN && request.destination === 'image') {
    event.respondWith(image(event))
  } else if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/assets/')) event.respondWith(asset(event))
    else if (url.pathname.startsWith('/_serverFn/')) {
      event.respondWith(networkFirst(event, DATA))
    }
  }
})

async function page(event, { pathname }) {
  try {
    return await networkFirst(event, PAGES)
  } catch {
    const kept = await caches.open(KEPT)
    return (
      (await kept.match(pathname, { ignoreVary: true })) ??
      (await kept.match(OFFLINE, { ignoreVary: true })) ??
      Response.error()
    )
  }
}

async function networkFirst(event, name) {
  const { request } = event
  try {
    const answer = await fetch(request)
    if (answer.ok && !answer.redirected) store(event, name, answer.clone())
    return answer
  } catch (error) {
    const known = await (await caches.open(name)).match(request, {
      ignoreVary: true,
    })
    if (known) return known
    throw error
  }
}

async function asset(event) {
  const known = await caches.match(event.request, { ignoreVary: true })
  if (known) return known
  const answer = await fetch(event.request)
  if (answer.ok) store(event, ASSETS, answer.clone())
  return answer
}

async function image(event) {
  const known = await (await caches.open(IMAGES)).match(event.request.url)
  if (known) return known
  try {
    // Browsers count an image without CORS as several megabytes of storage.
    const answer = await fetch(event.request.url, {
      mode: 'cors',
      credentials: 'omit',
    })
    if (answer.ok) store(event, IMAGES, answer.clone())
    return answer
  } catch {
    return fetch(event.request)
  }
}

/** Stores in the background and drops the oldest entries over the limit. */
function store(event, name, answer) {
  const write = async () => {
    const cache = await caches.open(name)
    await cache.put(event.request.url, answer)
    const keys = await cache.keys()
    await Promise.all(
      keys
        .slice(0, Math.max(0, keys.length - LIMITS[name]))
        .map((key) => cache.delete(key)),
    )
  }
  // A full disk must not break the page.
  event.waitUntil(write().catch(() => {}))
}

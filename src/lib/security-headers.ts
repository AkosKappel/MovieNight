/** For everything the Worker answers. Static files get theirs from public/_headers. */
export const securityHeaders = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
}

const IMAGES = 'https://image.tmdb.org'

/**
 * For pages. Only scripts with the nonce of the request run. Styles allow inline,
 * because the colours of posters are style attributes.
 */
export const contentSecurityPolicy = (nonce: string) =>
  [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    // The QR code of a room is a data address.
    `img-src 'self' data: ${IMAGES}`,
    `connect-src 'self' ${IMAGES}`,
    'frame-src https://www.youtube-nocookie.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')

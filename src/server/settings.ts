import {
  getCookie,
  getRequestHeader,
  setCookie,
} from '@tanstack/react-start/server'
import { z } from 'zod'

const DEFAULT_REGION = 'SK'

export const settings = z.object({
  region: z.string().regex(/^[A-Z]{2}$/),
  services: z.array(z.number().int().positive()).max(50),
})
export type Settings = z.output<typeof settings>

/** Cookies, because the server needs them to render the right page at once. */
export function readSettings(): Settings {
  const region = settings.shape.region.safeParse(getCookie('region'))
  const services = settings.shape.services.safeParse(
    getCookie('services')?.split('.').map(Number),
  )
  return {
    region: region.data ?? visitorRegion(),
    services: services.data ?? [],
  }
}

export function writeSettings({ region, services }: Settings) {
  const options = {
    path: '/',
    maxAge: 365 * 24 * 60 * 60,
    sameSite: 'lax',
    httpOnly: true,
    secure: import.meta.env.PROD,
  } as const
  setCookie('region', region, options)
  setCookie('services', services.join('.'), options)
}

/** Cloudflare adds the visitor's country; XX and T1 mean it is not known. */
function visitorRegion() {
  const country = getRequestHeader('cf-ipcountry')
  return country && /^[A-Z]{2}$/.test(country) && country !== 'XX'
    ? country
    : DEFAULT_REGION
}

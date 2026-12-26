import { createFileRoute, useHydrated, useRouter } from '@tanstack/react-router'
import { useRef, useState } from 'react'

import { Select } from '@/components/select'
import { useShowAll } from '@/components/show-all'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { regionName } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { imageUrl } from '@/lib/image'
import { getSettings, saveSettings } from '@/server/titles.functions'

const SERVICES_SHOWN = 24

export const Route = createFileRoute('/settings')({
  loader: () => getSettings(),
  head: () => pageHead('Where you watch'),
  component: SettingsPage,
})

function SettingsPage() {
  const router = useRouter()
  // A choice made before the script runs would be lost.
  const hydrated = useHydrated()
  const { regions, available, ...saved } = Route.useLoaderData()
  const [region, setRegion] = useState(saved.region)
  const [services, setServices] = useState(saved.services)
  const [status, setStatus] = useState('')
  const { shown, button } = useShowAll(available, SERVICES_SHOWN)
  // One after the other, so that the last choice is the one that stays.
  const saving = useRef(Promise.resolve())

  function save(data: { region: string; services: number[] }) {
    setRegion(data.region)
    setServices(data.services)
    setStatus('Saving')
    saving.current = saving.current.then(async () => {
      try {
        await saveSettings({ data })
        // Every page depends on these settings.
        await router.invalidate()
        setStatus('Saved in this browser')
      } catch {
        setStatus('Not saved. Check your connection and choose again.')
      }
    })
  }

  const visible = available.filter(
    (service) => shown.includes(service) || services.includes(service.id),
  )
  const names = regions
    .map((code) => ({ code, name: regionName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 grid-cols-1 content-start gap-10 gutter pt-4 pb-16 outline-none"
      >
        <div className="grid gap-5">
          <h1 className="text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
            Where you watch
          </h1>
          <p className="max-w-[54ch] text-xl text-pretty">
            Your country decides what is in cinemas and where a title can be
            streamed. Your services become a filter in Films and TV.
          </p>
          <p role="status" className="min-h-6 font-bold">
            {status}
          </p>
        </div>
        <section className="grid justify-items-start gap-4">
          <h2 className="text-[clamp(1.75rem,3.4vw,3rem)]">Country</h2>
          <Select
            label="Country"
            value={region}
            onChange={(value) => save({ region: value, services })}
          >
            {names.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
        </section>
        <fieldset disabled={!hydrated} className="grid min-w-0 gap-5">
          <legend className="mb-5 text-[clamp(1.75rem,3.4vw,3rem)] leading-none font-bold tracking-[-0.035em]">
            Streaming services
          </legend>
          {available.length === 0 && (
            <p className="text-xl">
              No streaming services are known for this country.
            </p>
          )}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-2.5">
            {visible.map(({ id, name, logo }) => (
              <li key={id}>
                <label className="flex min-h-20 cursor-pointer items-center gap-4 rounded-art bg-chip px-4 py-3 text-lg leading-tight font-bold has-checked:bg-ground-ink has-checked:text-ground has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ground-ink">
                  <input
                    type="checkbox"
                    checked={services.includes(id)}
                    onChange={(event) =>
                      save({
                        region,
                        services: event.target.checked
                          ? [...services, id]
                          : services.filter((service) => service !== id),
                      })
                    }
                    className="peer sr-only"
                  />
                  {logo ? (
                    <img
                      src={imageUrl(logo, 'w92')}
                      alt=""
                      loading="lazy"
                      className="size-12 rounded-xl"
                    />
                  ) : (
                    <span className="size-12 rounded-xl bg-current/15" />
                  )}
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                    {name}
                  </span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 16"
                    className="hidden w-5 fill-none stroke-current stroke-3 peer-checked:block"
                  >
                    <path d="m2 8 6 6L18 2" />
                  </svg>
                </label>
              </li>
            ))}
          </ul>
          {button}
        </fieldset>
        <p className="text-sm">Availability from JustWatch.</p>
      </main>
      <SiteFooter />
    </div>
  )
}

import { createFileRoute, useHydrated, useRouter } from '@tanstack/react-router'
import { useRef, useState } from 'react'

import { mainButton } from '@/components/library-page'
import { Select } from '@/components/select'
import { useShowAll } from '@/components/show-all'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { byName, regionName } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { imageUrl } from '@/lib/image'
import { useInstall } from '@/lib/offline'
import { setTheme, themes, useTheme } from '@/lib/theme'
import { m } from '@/paraglide/messages.js'
import { getLocale, locales, setLocale } from '@/paraglide/runtime.js'
import { getSettings, saveSettings } from '@/server/titles.functions'

const SERVICES_SHOWN = 24

const themeNames = {
  system: m.theme_system,
  light: m.theme_light,
  dark: m.theme_dark,
}
/** Each language in its own words, for those who cannot read the current one. */
const languageNames = { en: 'English', sk: 'Slovenčina', hu: 'Magyar' }

const heading =
  'mb-4 text-[clamp(1.75rem,3.4vw,3rem)] leading-none font-bold tracking-[-0.035em]'

export const Route = createFileRoute('/settings')({
  loader: () => getSettings(),
  head: () => pageHead(m.settings_title()),
  component: SettingsPage,
})

function SettingsPage() {
  const router = useRouter()
  const theme = useTheme()
  const install = useInstall()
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
    setStatus(m.saving())
    saving.current = saving.current.then(async () => {
      try {
        await saveSettings({ data })
        // Every page depends on these settings.
        await router.invalidate()
        setStatus(m.saved())
      } catch {
        setStatus(m.not_saved())
      }
    })
  }

  const visible = available.filter(
    (service) => shown.includes(service) || services.includes(service.id),
  )
  const names = regions
    .map((code) => ({ code, name: regionName(code) }))
    .sort(byName)

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 grid-cols-1 content-start gap-10 gutter pt-4 pb-16 outline-none"
      >
        <h1 className="text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
          {m.settings_title()}
        </h1>
        <div className="flex flex-wrap gap-x-16 gap-y-10">
          <Choices
            legend={m.settings_language()}
            name="language"
            value={getLocale()}
            options={locales.map((locale) => ({
              value: locale,
              label: languageNames[locale],
            }))}
            // Keeps the choice in a cookie and loads the page again.
            onChange={(locale) => setLocale(locale)}
          />
          <Choices
            legend={m.settings_theme()}
            name="theme"
            value={theme}
            options={themes.map((value) => ({
              value,
              label: themeNames[value](),
            }))}
            onChange={setTheme}
          />
        </div>
        {install && (
          <section className="grid justify-items-start gap-4">
            <h2 className={heading}>{m.install_heading()}</h2>
            <p className="-mt-4 max-w-[60ch] text-lg text-pretty">
              {m.install_text()}
            </p>
            <button type="button" className={mainButton} onClick={install}>
              {m.install_button()}
            </button>
          </section>
        )}
        <section className="grid justify-items-start">
          <h2 className={heading}>{m.settings_country()}</h2>
          <Select
            label={m.settings_country()}
            value={region}
            onChange={(value) => save({ region: value, services })}
          >
            {names.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
          <p className="mt-4 max-w-[60ch] text-lg text-pretty">
            {m.settings_intro()}
          </p>
        </section>
        <fieldset disabled={!hydrated} className="grid min-w-0 gap-5">
          <legend className={heading}>{m.settings_services()}</legend>
          <p role="status" className="-mt-2 min-h-6 font-bold">
            {status}
          </p>
          {available.length === 0 && (
            <p className="text-xl">{m.settings_no_services()}</p>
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
        <p className="text-sm">{m.justwatch()}</p>
      </main>
      <SiteFooter />
    </div>
  )
}

/** A few options side by side, of which one is chosen. */
function Choices<T extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: {
  legend: string
  name: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  const hydrated = useHydrated()
  return (
    <fieldset disabled={!hydrated}>
      <legend className={heading}>{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            lang={name === 'language' ? option.value : undefined}
            className="flex min-h-12 cursor-pointer items-center rounded-button bg-chip px-5 font-bold has-checked:bg-ground-ink has-checked:text-ground has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ground-ink"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: HomePage })

function HomePage() {
  return (
    <main className="grid min-h-dvh place-content-center gap-3 p-6 text-center">
      <h1 className="text-4xl font-semibold">Movie Night</h1>
      <p className="text-lg">What are we watching tonight?</p>
    </main>
  )
}

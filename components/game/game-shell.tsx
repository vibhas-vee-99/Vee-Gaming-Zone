'use client'

import Link from 'next/link'
import { createContext, useContext, useEffect, useState } from 'react'
import { ThemeToggle } from '@/components/theme-toggle'
import { SoundToggle } from '@/components/sound-toggle'

const games = [
  { id: 'snakes', href: '/', label: 'Snakes & Ladders' },
  { id: 'chess', href: '/chess', label: 'Chess' },
  { id: 'ludo', href: '/ludo', label: 'Ludo' },
] as const
const MatchActivity = createContext<(active: boolean) => void>(() => {})

export function useGameInProgress(active: boolean) {
  const report = useContext(MatchActivity)
  useEffect(() => {
    report(active)
    return () => report(false)
  }, [active, report])
}

function confirmSwitch(current: string, destination: string) {
  return window.confirm(`Leave ${current} and switch to ${destination}? Your current game will end.`)
}

export function GameShell({ children, game = 'snakes' }: { children: React.ReactNode; game?: typeof games[number]['id'] }) {
  const [active, setActive] = useState(false)
  const current = games.find(item => item.id === game)!
  useEffect(() => {
    if (!active) return
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    // A history traversal can switch games without clicking one of the links.
    const navigation = (window as Window & { navigation?: EventTarget }).navigation
    function onHistory(event: Event) {
      const change = event as Event & { navigationType: string; destination: { url: string; sameDocument: boolean } }
      if (change.navigationType !== 'traverse' || !change.cancelable || !change.destination.sameDocument) return
      const path = new URL(change.destination.url).pathname
      const target = games.find(item => item.href === (path === '/local' ? '/' : path))
      if (target && target.id !== game && !confirmSwitch(current.label, target.label)) event.preventDefault()
    }
    window.addEventListener('beforeunload', beforeUnload)
    navigation?.addEventListener('navigate', onHistory)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      navigation?.removeEventListener('navigate', onHistory)
    }
  }, [active, current, game])
  return (
    <MatchActivity.Provider value={setActive}><div data-game={game} className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-8">
        <nav aria-label="Games" className="flex items-center gap-1 rounded-lg border p-1 text-sm font-semibold">
          {games.map((item) => (
            <Link key={item.id} href={item.href} aria-current={game === item.id ? 'page' : undefined}
              onNavigate={event => {
                if (item.id === game || (active && !confirmSwitch(current.label, item.label))) event.preventDefault()
              }}
              className={`rounded-md px-3 py-1.5 ${game === item.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2"><SoundToggle /><ThemeToggle /></div>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-10 md:px-8">{children}</main>
    </div></MatchActivity.Provider>
  )
}

export function GameLayout({ board, panel }: { board: React.ReactNode; panel: React.ReactNode }) {
  return (
    <div className="flex w-full max-w-5xl flex-col items-center gap-6 md:flex-row md:items-start md:justify-center">
      <div className="flex w-full justify-center md:flex-1">{board}</div>
      <section
        aria-label="Game controls"
        className="flex w-full max-w-[520px] flex-col gap-5 rounded-xl bg-card p-5 text-card-foreground md:w-72 md:shrink-0 lg:w-80"
      >
        {panel}
      </section>
    </div>
  )
}

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{label}</span>
      <div role="group" aria-label={label} className="flex overflow-hidden rounded-lg border">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`px-3.5 py-1.5 font-semibold [&+&]:border-l focus-visible:outline-2 focus-visible:outline-ring ${
              o.value === value ? 'bg-primary text-primary-foreground' : 'hover:text-foreground'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

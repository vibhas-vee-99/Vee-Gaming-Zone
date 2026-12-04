import Link from 'next/link'
import { ThemeToggle } from '@/components/theme-toggle'

export function GameShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 px-4 py-4 md:px-8">
        <Link href="/" className="text-lg font-bold tracking-tight text-foreground">
          Snakes &amp; Ladders
        </Link>
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pb-10 md:px-8">{children}</main>
    </div>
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

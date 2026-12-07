'use client'

import { Moon, MoonStar, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const THEMES = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'black', label: 'Black', Icon: MoonStar },
] as const

type Theme = (typeof THEMES)[number]['value']

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null)

  useEffect(() => {
    setTheme((document.documentElement.dataset.theme as Theme) || 'dark')
    function onStorage(event: StorageEvent) {
      if (event.key !== 'sl-theme' && event.key !== null) return
      const next = THEMES.find(t => t.value === event.newValue)?.value ??
        (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
      document.documentElement.dataset.theme = next
      setTheme(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function choose(next: Theme) {
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('sl-theme', next)
    } catch {}
    setTheme(next)
  }

  return (
    <div role="group" aria-label="Color theme" className="flex overflow-hidden rounded-lg border">
      {THEMES.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          onClick={() => choose(value)}
          aria-pressed={theme === value}
          title={`${label} mode`}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
            '[&+&]:border-l',
            theme === value
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <Icon className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{label}</span>
          <span className="sr-only sm:hidden">{label} mode</span>
        </button>
      ))}
    </div>
  )
}

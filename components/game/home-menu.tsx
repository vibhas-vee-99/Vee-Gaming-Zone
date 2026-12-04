'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Monitor, Plus, Users } from 'lucide-react'
import { api, loadName, saveName, saveSession, type RoomWithSession } from '@/lib/room-client'

const inputClass =
  'w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring'

export function HomeMenu() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [pending, setPending] = useState<'create' | 'join' | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(loadName())
  }, [])

  async function go(kind: 'create' | 'join') {
    setError(null)
    const trimmed = name.trim()
    if (!trimmed) return setError('Enter your name first.')
    const roomCode = code.trim().toUpperCase()
    if (kind === 'join' && roomCode.length !== 5) return setError('Enter the 5-character room code.')
    setPending(kind)
    try {
      const result = await api<RoomWithSession>(
        kind === 'create' ? '/api/rooms' : `/api/rooms/${roomCode}/join`,
        { name: trimmed },
      )
      saveName(trimmed)
      saveSession(result.room.code, result.session)
      router.push(`/room/${result.room.code}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
      setPending(null)
    }
  }

  return (
    <div className="flex w-full max-w-xl flex-col gap-8 pt-6 md:pt-14">
      <div className="flex flex-col gap-3">
        <h1 className="text-4xl font-bold tracking-tight text-balance md:text-5xl">
          Climb the ladders. Dodge the snakes.
        </h1>
        <p className="leading-relaxed text-muted-foreground text-pretty">
          Start a room and share the code so up to 4 friends can play from their own devices, or play here on one
          screen.
        </p>
      </div>

      <section aria-labelledby="online-heading" className="flex flex-col gap-5 rounded-xl bg-card p-5 text-card-foreground">
        <h2 id="online-heading" className="flex items-center gap-2 font-semibold">
          <Users className="size-5" aria-hidden="true" /> Play online
        </h2>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="name" className="text-sm font-medium">
            Your name
          </label>
          <input
            id="name"
            value={name}
            maxLength={16}
            autoComplete="nickname"
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Priya"
            className={inputClass}
          />
        </div>

        <button
          type="button"
          onClick={() => go('create')}
          disabled={pending !== null}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
          {pending === 'create' ? 'Creating room...' : 'Create a room'}
        </button>

        <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          or join with a code
          <span className="h-px flex-1 bg-border" />
        </div>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            go('join')
          }}
        >
          <label htmlFor="code" className="sr-only">
            Room code
          </label>
          <input
            id="code"
            value={code}
            maxLength={5}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="ABCDE"
            className={`${inputClass} font-mono text-base tracking-[0.3em] uppercase`}
          />
          <button
            type="submit"
            disabled={pending !== null}
            className="shrink-0 rounded-lg border px-4 py-2.5 text-sm font-semibold hover:bg-secondary disabled:opacity-50"
          >
            {pending === 'join' ? 'Joining...' : 'Join'}
          </button>
        </form>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </section>

      <Link
        href="/local"
        className="flex items-center justify-between gap-3 rounded-xl border px-5 py-4 transition-colors hover:bg-card"
      >
        <span className="flex items-center gap-2 font-semibold">
          <Monitor className="size-5" aria-hidden="true" /> Play on this device
        </span>
        <span className="text-sm text-muted-foreground">2 to 4 players or vs computer</span>
      </Link>
    </div>
  )
}

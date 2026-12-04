'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { Check, Copy, Link as LinkIcon } from 'lucide-react'
import { Board } from '@/components/game/board'
import { Die } from '@/components/game/die'
import { GameLayout } from '@/components/game/game-shell'
import { PlayerList } from '@/components/game/player-list'
import { MAX_PLAYERS, MIN_PLAYERS } from '@/lib/game'
import { ApiError, api, loadName, loadSession, saveName, saveSession, type RoomWithSession } from '@/lib/room-client'
import type { PublicRoom, Session } from '@/lib/rooms-types'

const fetchRoom = (url: string) => api<PublicRoom>(url)

function CopyButton({ text, label, icon }: { text: string; label: string; icon: 'code' | 'link' }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      window.prompt('Copy this:', text)
    }
  }
  const Icon = copied ? Check : icon === 'code' ? Copy : LinkIcon
  return (
    <button
      type="button"
      onClick={copy}
      className="flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-secondary"
    >
      <Icon className="size-4" aria-hidden="true" />
      {copied ? 'Copied' : label}
    </button>
  )
}

function RoomCode({ code }: { code: string }) {
  const [link, setLink] = useState(`/room/${code}`)
  useEffect(() => setLink(`${window.location.origin}/room/${code}`), [code])
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">Room code</span>
        <span className="font-mono text-4xl font-bold tracking-[0.25em] text-foreground">{code}</span>
      </div>
      <div className="flex gap-2">
        <CopyButton text={code} label="Copy code" icon="code" />
        <CopyButton text={link} label="Copy link" icon="link" />
      </div>
    </div>
  )
}

function JoinForm({ code, onJoined }: { code: string; onJoined: (r: RoomWithSession) => void }) {
  const [name, setName] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => setName(loadName()), [])

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!name.trim()) return setError('Enter your name first.')
        setPending(true)
        setError(null)
        try {
          const result = await api<RoomWithSession>(`/api/rooms/${code}/join`, { name: name.trim() })
          saveName(name.trim())
          saveSession(code, result.session)
          onJoined(result)
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not join.')
        } finally {
          setPending(false)
        }
      }}
    >
      <label htmlFor="join-name" className="text-sm font-medium">
        Your name
      </label>
      <div className="flex gap-2">
        <input
          id="join-name"
          value={name}
          maxLength={16}
          autoComplete="nickname"
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {pending ? 'Joining...' : 'Join room'}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}

export function OnlineRoom({ code }: { code: string }) {
  const { data: room, error, mutate } = useSWR<PublicRoom>(`/api/rooms/${code}`, fetchRoom, {
    refreshInterval: 1000,
    dedupingInterval: 400,
  })
  const [session, setSession] = useState<Session | null>(null)
  const [animating, setAnimating] = useState(false)
  const [pending, setPending] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => setSession(loadSession(code)), [code])

  async function act(action: 'start' | 'roll') {
    if (!session) return
    setPending(true)
    setActionError(null)
    try {
      const next = await api<PublicRoom>(`/api/rooms/${code}/${action}`, session)
      await mutate(next, { revalidate: false })
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setPending(false)
    }
  }

  if (error && !room) {
    const notFound = error instanceof ApiError && (error.status === 404 || error.status === 400)
    return (
      <div className="flex w-full max-w-md flex-col gap-4 rounded-xl bg-card p-6 pt-6 text-center">
        <h1 className="text-xl font-bold">{notFound ? 'Room not found' : 'Could not load the room'}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {notFound ? `There is no room with the code ${code}.` : error.message}
        </p>
        <Link href="/" className="rounded-lg bg-primary px-4 py-2.5 font-semibold text-primary-foreground">
          Back to menu
        </Link>
      </div>
    )
  }

  if (!room) {
    return <p className="pt-16 text-muted-foreground">Loading room {code}...</p>
  }

  const { game, hostId } = room
  const me = session ? game.players.find((p) => p.id === session.playerId) : undefined
  const isHost = me?.id === hostId
  const onJoined = (r: RoomWithSession) => {
    setSession(r.session)
    mutate(r.room, { revalidate: false })
  }

  if (game.status === 'lobby') {
    const canStart = game.players.length >= MIN_PLAYERS
    return (
      <div className="flex w-full max-w-md flex-col gap-6 rounded-xl bg-card p-6 text-card-foreground">
        <RoomCode code={code} />
        <p className="text-sm leading-relaxed text-muted-foreground">
          Share the code or link with friends. Up to {MAX_PLAYERS} players can join.
        </p>
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">
            Players ({game.players.length}/{MAX_PLAYERS})
          </h2>
          <PlayerList players={game.players} activeIndex={null} meId={me?.id} hostId={hostId} showPositions={false} />
        </div>

        {!me && game.players.length < MAX_PLAYERS && <JoinForm code={code} onJoined={onJoined} />}
        {!me && game.players.length >= MAX_PLAYERS && (
          <p className="text-sm text-muted-foreground">This room is full.</p>
        )}

        {isHost ? (
          <button
            type="button"
            disabled={!canStart || pending}
            onClick={() => act('start')}
            className="rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            {canStart ? (pending ? 'Starting...' : 'Start game') : 'Waiting for at least 1 more player'}
          </button>
        ) : (
          me && <p className="text-sm text-muted-foreground">Waiting for the host to start the game...</p>
        )}
        {actionError && (
          <p role="alert" className="text-sm text-destructive">
            {actionError}
          </p>
        )}
      </div>
    )
  }

  const current = game.players[game.turn]
  const myTurn = game.status === 'playing' && current?.id === me?.id
  const status = animating ? 'Moving...' : game.message

  return (
    <GameLayout
      board={<Board players={game.players} lastMove={game.lastMove} onAnimatingChange={setAnimating} />}
      panel={
        <>
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">Room</span>
              <span className="font-mono text-xl font-bold tracking-[0.2em]">{code}</span>
            </div>
            <CopyButtonCompact code={code} />
          </div>

          {!me && <p className="rounded-lg bg-secondary px-3 py-2 text-sm text-muted-foreground">You are watching this game.</p>}

          <PlayerList
            players={game.players}
            activeIndex={game.status === 'playing' ? game.turn : game.winner}
            meId={me?.id}
            hostId={hostId}
          />

          <div className="flex items-center gap-4">
            <Die value={game.lastMove?.roll ?? 1} rollId={game.lastMove?.id ?? 0} />
            {game.status === 'playing' ? (
              <button
                type="button"
                onClick={() => act('roll')}
                disabled={!myTurn || animating || pending}
                className="flex-1 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
              >
                {myTurn ? (pending ? 'Rolling...' : 'Roll dice') : `${current?.name}'s turn`}
              </button>
            ) : isHost ? (
              <button
                type="button"
                onClick={() => act('start')}
                disabled={pending || animating}
                className="flex-1 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50"
              >
                Play again
              </button>
            ) : (
              <p className="flex-1 text-sm text-muted-foreground">Waiting for the host to start a new game.</p>
            )}
          </div>

          <p className="min-h-10 text-sm leading-relaxed text-muted-foreground" aria-live="polite">
            {status}
          </p>
          {actionError && (
            <p role="alert" className="text-sm text-destructive">
              {actionError}
            </p>
          )}
        </>
      }
    />
  )
}

function CopyButtonCompact({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        const link = `${window.location.origin}/room/${code}`
        try {
          await navigator.clipboard.writeText(link)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          window.prompt('Copy this link:', link)
        }
      }}
      className="flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-secondary"
    >
      {copied ? <Check className="size-4" aria-hidden="true" /> : <LinkIcon className="size-4" aria-hidden="true" />}
      {copied ? 'Copied' : 'Invite'}
    </button>
  )
}

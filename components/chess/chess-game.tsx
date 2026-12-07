'use client'

import { useEffect, useMemo, useState } from 'react'
import type { Color, Square } from 'chess.js'
import { Cpu, Play, Timer, UserRound, UsersRound } from 'lucide-react'
import { ChessBoard, pieceNames } from './chess-board'
import { confirmRestart, useGameInProgress } from '@/components/game/game-shell'
import { playSound } from '@/lib/game-sound'
import { changeClock, checkClock, computerMove, opposite, playMove, position, sideName, startMatch, timeLeft,
  type InputMove, type Match, type Mode, type Promotion } from '@/lib/chess-match'

const field = 'mt-1.5 w-full rounded-lg border bg-background px-3 py-2.5 text-sm text-foreground'
const noMoves: InputMove[] = []

function formatTime(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function ClockSetting({ minutes, change }: { minutes: number; change: (n: number) => void }) {
  return (
    <label className="block text-sm font-semibold">Time per player
      <select className={field} value={minutes} onChange={e => change(Number(e.target.value))}>
        <option value={0}>No timer</option>
        {[1, 3, 5, 10, 15, 30].map(n => <option key={n} value={n}>{n} {n === 1 ? 'minute' : 'minutes'}</option>)}
      </select>
    </label>
  )
}

export function ChessGame() {
  const [mode, setMode] = useState<Mode>('local')
  const [white, setWhite] = useState('')
  const [black, setBlack] = useState('')
  const [minutes, setMinutes] = useState(0)
  const [match, setMatch] = useState<Match | null>(null)
  const [now, setNow] = useState(0)
  const [selected, select] = useState<Square | null>(null)
  const [promotion, setPromotion] = useState<InputMove | null>(null)
  const history = match?.history ?? noMoves
  const game = useMemo(() => position(history), [history])
  const legal = useMemo(() => selected ? game.moves({ square: selected, verbose: true }) : [], [game, selected])
  const notation = useMemo(() => game.history(), [game])
  const facing = match?.mode === 'local' ? match.turn : 'w'
  const cpuTurn = match?.mode === 'computer' && match.turn === 'b'
  const running = !!match && !match.result
  useGameInProgress(running)
  const result = match?.result
  const drawn = match?.drawn

  useEffect(() => {
    const move = notation.at(-1)
    if (result) playSound(drawn ? 'home' : 'win')
    else if (move) playSound(move.endsWith('+') ? 'check' : move.includes('x') ? 'capture' : 'step')
  }, [notation, result, drawn])

  useEffect(() => {
    if (!running || !match?.minutes) return
    const tick = () => {
      const at = performance.now()
      setNow(at)
      setMatch(current => current ? checkClock(current, at) : null)
    }
    const id = window.setInterval(tick, 150)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [running, match?.minutes])

  useEffect(() => {
    if (!match || match.result || !cpuTurn) return
    const id = setTimeout(() => {
      const move = computerMove(game.fen())
      const at = performance.now()
      if (move) {
        setNow(at)
        setMatch(current => current === match ? playMove(current, move, at) : current)
      }
    }, 350)
    return () => clearTimeout(id)
  }, [cpuTurn, game, match])

  function commit(move: InputMove) {
    const at = performance.now()
    setNow(at)
    setMatch(current => current && current.history === history ? playMove(current, move, at) : current)
    select(null)
    setPromotion(null)
  }

  function choose(square: Square) {
    if (!running || cpuTurn || promotion) return
    const move = legal.find(m => m.to === square)
    if (move) {
      if (move.promotion) setPromotion({ from: move.from, to: square })
      else commit({ from: move.from, to: square })
    } else {
      playSound('click')
      select(selected !== square && game.get(square)?.color === game.turn() ? square : null)
    }
  }

  function start() {
    const at = performance.now()
    select(null)
    setPromotion(null)
    setNow(at)
    setMatch(startMatch(mode, white, black, minutes, at))
  }

  function player(side: Color) {
    const name = match?.names[side] || (side === 'w' ? white.trim() : mode === 'computer' ? 'Computer' : black.trim()) || sideName(side)
    const active = running && match.turn === side
    const Avatar = (match?.mode ?? mode) === 'computer' && side === 'b' ? Cpu : UserRound
    return (
      <div className="chess-player" data-active={active}>
        <span aria-hidden="true" className="chess-seat" data-color={side}><Avatar size={16} /></span>
        <span className="truncate font-semibold">{name}</span>
        {name !== sideName(side) && <span className="text-xs text-muted-foreground">{sideName(side)}</span>}
        {!!(match?.minutes ?? minutes) && <span aria-label={`${name}'s clock`}
          className={`ml-auto flex items-center gap-2 rounded-md px-3 py-1 font-mono text-lg tabular-nums ${active ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>
          <Timer size={14} aria-hidden="true" />
          {formatTime(match ? timeLeft(match, side, now) : minutes * 60000)}
        </span>}
      </div>
    )
  }

  return (
    <div className="game-page chess-page">
      <h1 className="game-title">Chess</h1>
      <div className="game-layout">
        <div className="chess-table">
          {player(opposite(facing))}
          <div className="relative">
            <ChessBoard game={game} facing={facing} selected={selected} moves={running ? legal : []}
              last={history.at(-1)} enabled={running && !cpuTurn && !promotion} onSquare={choose} />
            {promotion && running && <div className="absolute inset-0 flex items-center justify-center bg-black/45">
              <section aria-label="Pawn promotion" className="chess-promotion rounded-xl bg-card p-4 shadow-xl" onKeyDown={event => {
                if (event.key === 'Escape') setPromotion(null)
              }}>
                <h2 className="mb-3 font-bold">Promote pawn</h2>
                <div className="grid grid-cols-2 gap-2">{(['q', 'r', 'b', 'n'] as Promotion[]).map(p =>
                  <button type="button" key={p} autoFocus={p === 'q'} className="rounded-lg border px-3 py-2 capitalize" onClick={() => commit({ ...promotion, promotion: p })}>{pieceNames[p]}</button>)}</div>
                <button type="button" className="mt-3 w-full rounded-lg border px-3 py-2" onClick={() => setPromotion(null)}>Cancel</button>
              </section>
            </div>}
          </div>
          {player(facing)}
        </div>
        <section aria-label="Chess controls" className="game-panel">
          {!match ? <form className="grid gap-5" onSubmit={e => { e.preventDefault(); start() }}>
            <h2 className="text-xl font-bold">Set up a game</h2>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Opponent</legend>
              <div className="flex rounded-lg border bg-background p-1">
                {(['local', 'computer'] as const).map(m => <button key={m} type="button" aria-pressed={mode === m}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-md px-2 py-2 text-sm font-semibold ${mode === m ? 'bg-secondary text-foreground' : 'text-muted-foreground'}`}
                  onClick={() => setMode(m)}>{m === 'local' ? <UsersRound size={16} aria-hidden="true" /> : <Cpu size={16} aria-hidden="true" />}{m === 'local' ? 'Two players' : 'Computer'}</button>)}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{mode === 'local' ? 'The board turns to face each player after every move.' : 'You play White. The computer plays Black.'}</p>
            </fieldset>
            <fieldset className={`grid gap-3 ${mode === 'local' ? 'grid-cols-2' : ''}`}>
              <legend className="mb-2 text-sm font-semibold">Player names <span className="font-normal text-muted-foreground">(optional)</span></legend>
              <label className="text-sm">White<input className={field} maxLength={32} placeholder="White" value={white} onChange={e => setWhite(e.target.value)} /></label>
              {mode === 'local' && <label className="text-sm">Black<input className={field} maxLength={32} placeholder="Black" value={black} onChange={e => setBlack(e.target.value)} /></label>}
            </fieldset>
            <ClockSetting minutes={minutes} change={setMinutes} />
            <button className="chess-start flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground" type="submit">
              <Play size={16} fill="currentColor" aria-hidden="true" />Start game
            </button>
          </form> : <div className="grid gap-5">
            <div aria-live="polite">
              <p className="mb-1 text-sm text-muted-foreground">{match.result ? 'Game over' : `Move ${Math.floor(history.length / 2) + 1} · ${sideName(match.turn)}`}</p>
              <h2 className="break-words text-xl font-bold">{match.result || (cpuTurn ? 'Computer is thinking…' : `${match.names[match.turn]} to move`)}</h2>
              {running && game.isCheck() && <p className="mt-1 font-semibold">Check</p>}
            </div>
            {running && <p className="text-sm text-muted-foreground">Select a piece to see its legal moves, then select a destination.</p>}
            {!!notation.length && <div>
              <h3 className="mb-2 text-sm font-semibold">Latest moves</h3>
              <ol className="grid gap-1 font-mono text-sm">{Array.from({ length: Math.ceil(notation.length / 2) }, (_, i) => i).slice(-4).map(i =>
                <li key={i} className="grid grid-cols-[2rem_1fr_1fr] rounded bg-secondary px-2 py-1">
                  <span className="text-muted-foreground">{i + 1}.</span><span>{notation[i * 2]}</span><span>{notation[i * 2 + 1]}</span>
                </li>)}</ol>
            </div>}
            {running && <details className="border-y py-3">
              <summary className="cursor-pointer text-sm font-semibold">Clock settings</summary>
              <div className="mt-3"><ClockSetting minutes={match.minutes} change={n => {
                const at = performance.now()
                setNow(at)
                setMinutes(n)
                setMatch(current => current ? changeClock(current, n, at) : null)
              }} /></div>
              <p className="mt-2 text-xs text-muted-foreground">Changing the limit resets both clocks.</p>
            </details>}
            <button type="button" className="rounded-lg border px-4 py-2.5 font-semibold" onClick={() => {
              if (confirmRestart(running)) { setMatch(null); select(null); setPromotion(null) }
            }}>New game</button>
          </div>}
        </section>
      </div>
    </div>
  )
}

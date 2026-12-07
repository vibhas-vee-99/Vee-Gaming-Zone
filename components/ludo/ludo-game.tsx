'use client'

import { useEffect, useRef, useState } from 'react'
import { Die } from '@/components/game/die'
import { confirmRestart, Segmented, useGameInProgress } from '@/components/game/game-shell'
import { rollDie } from '@/lib/game'
import { playSound } from '@/lib/game-sound'
import { chooseToken, computerToken, HOME, legalTokens, newLudo, rollLudo, stepLudo, teams } from '@/lib/ludo'
import { LudoBoard } from './ludo-board'

export function LudoGame() {
  const [game, setGame] = useState(() => newLudo(2))
  const [computer, setComputer] = useState(false)
  const heard = useRef(0)
  const cpuTurn = computer && game.turn !== 0
  const choices = game.phase === 'choose' && !cpuTurn ? legalTokens(game) : []
  const active = teams[game.seats[game.turn].team]
  const inProgress = game.rolls > 0 && game.phase !== 'finished'
  useGameInProgress(inProgress)

  useEffect(() => {
    if (game.event && game.event !== heard.current) playSound(game.cue)
    heard.current = game.event
  }, [game.event, game.cue])

  useEffect(() => {
    if (game.phase !== 'moving' && (!cpuTurn || game.phase === 'finished')) return
    const timer = setTimeout(() => {
      const next = game.phase === 'moving' ? stepLudo(game)
        : game.phase === 'choose' ? chooseToken(game, computerToken(game)) : rollLudo(game, rollDie())
      setGame(current => current === game ? next : current)
    }, game.phase === 'moving' ? 165 : 700)
    return () => clearTimeout(timer)
  }, [game, cpuTurn])

  function choose(token: number) { setGame(current => chooseToken(current, token)) }
  function reset(count = game.seats.length, cpu = computer) {
    if (!confirmRestart(inProgress)) return
    setComputer(cpu)
    setGame(newLudo(count))
  }
  const rollLabel = game.phase === 'finished' ? 'Game finished' : game.phase === 'moving' ? 'Moving…'
    : cpuTurn ? 'Computer’s turn' : game.phase === 'choose' ? 'Choose a token' : 'Roll for ' + active.name

  return <div className="game-page">
    <h1 className="game-title">Ludo</h1>
    <div className="game-layout">
      <LudoBoard game={game} choices={choices} choose={choose} />
      <section aria-label="Ludo controls" className="game-panel grid gap-5">
        <div aria-live="polite" aria-atomic="true">
          <h2 className="flex items-center gap-2 text-xl font-bold"><span aria-hidden="true" className="size-3 rounded-full" style={{ background: active.color }} />
            {game.phase === 'finished' ? active.name + ' wins' : active.name + '’s turn'}</h2>
          <p className="mt-1 min-h-10 text-sm text-muted-foreground">{cpuTurn && game.phase === 'choose'
            ? `${active.name} rolled ${game.die}. The computer is choosing a token.` : game.message}</p>
        </div>
        <div className="flex items-center gap-3">
          <Die value={game.die} rollId={game.rolls} />
          <button type="button" data-game-sound disabled={cpuTurn || game.phase !== 'roll'}
            className="flex-1 rounded-lg bg-primary px-3 py-3 font-bold text-primary-foreground disabled:opacity-55"
            onClick={() => { const die = rollDie(); setGame(current => rollLudo(current, die)) }}>{rollLabel}</button>
        </div>
        {choices.length > 0 && <div role="group" aria-label="Choose a token" className="flex flex-wrap gap-2">
          {choices.map(token => <button key={token} type="button" data-game-sound onClick={() => choose(token)}
            className="rounded-md border px-3 py-2 text-sm font-semibold">Token {token + 1}</button>)}
        </div>}
        <ul aria-label="Tokens home" className="grid gap-2">
          {game.seats.map((seat, i) => <li key={seat.team} aria-current={i === game.turn ? 'true' : undefined}
            className="flex items-center gap-2.5 rounded-lg bg-secondary px-3 py-2 text-sm">
            <span className="size-3 rounded-full" style={{ background: teams[seat.team].color }} />
            <span className="font-semibold">{teams[seat.team].name}{computer && i > 0 ? ' · CPU' : ''}</span>
            <span className="ml-auto tabular-nums">{seat.tokens.filter(p => p === HOME).length}/4 home</span>
          </li>)}
        </ul>
        <Segmented label="Players" value={game.seats.length} options={[2,3,4].map(n => ({ value: n, label: String(n) }))} onChange={count => reset(count)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={computer} onChange={e => reset(game.seats.length, e.target.checked)} />Play against the computer</label>
        <details className="border-t pt-3 text-sm"><summary className="cursor-pointer font-semibold">How to play</summary>
          <p className="mt-2 leading-relaxed text-muted-foreground">Roll a six to bring a token out or move one already on the board. A six gives another roll. Land on a rival to send them back to their yard. Starred spaces are safe. Follow your color’s lane and roll the exact number to finish. Bring all four tokens home to win.</p>
        </details>
        <button type="button" onClick={() => reset()} className="rounded-lg border px-3 py-2 font-semibold">New game</button>
      </section>
    </div>
  </div>
}

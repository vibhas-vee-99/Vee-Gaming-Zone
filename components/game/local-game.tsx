'use client'

import { useEffect, useState } from 'react'
import { Board } from '@/components/game/board'
import { Die } from '@/components/game/die'
import { GameLayout, Segmented, useGameInProgress } from '@/components/game/game-shell'
import { PlayerList } from '@/components/game/player-list'
import { applyRoll, rollDie, startGame, type GameState } from '@/lib/game'

function newGame(count: number, cpuOthers: boolean): GameState {
  return startGame(
    Array.from({ length: count }, (_, i) => ({
      id: `p${i + 1}`,
      name: i > 0 && cpuOthers ? `CPU ${i}` : `Player ${i + 1}`,
      pos: 0,
      isCpu: i > 0 && cpuOthers,
    })),
  )
}

export function LocalGame() {
  const [count, setCount] = useState(2)
  const [cpuOthers, setCpuOthers] = useState(false)
  const [game, setGame] = useState(() => newGame(2, false))
  const [animating, setAnimating] = useState(false)
  useGameInProgress(game.status === 'playing' && game.lastMove !== null)

  const current = game.players[game.turn]
  const cpuTurn = game.status === 'playing' && current?.isCpu

  useEffect(() => {
    if (!cpuTurn || animating) return
    const timer = setTimeout(() => setGame((g) => applyRoll(g, rollDie())), 700)
    return () => clearTimeout(timer)
  }, [cpuTurn, animating, game.lastMove?.id])

  function reset(nextCount = count, nextCpu = cpuOthers) {
    setCount(nextCount)
    setCpuOthers(nextCpu)
    setGame(newGame(nextCount, nextCpu))
  }

  const canRoll = game.status === 'playing' && !cpuTurn && !animating

  return (
    <GameLayout
      board={<Board players={game.players} lastMove={game.lastMove} onAnimatingChange={setAnimating} />}
      panel={
        <>
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-bold tracking-tight text-balance">Play on this device</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">Pass the device around, or play against the computer.</p>
          </div>

          <Segmented
            label="Players"
            value={count}
            options={[2, 3, 4].map((n) => ({ value: n, label: String(n) }))}
            onChange={(n) => reset(n, cpuOthers)}
          />

          <PlayerList players={game.players} activeIndex={game.status === 'playing' ? game.turn : null} />

          <div className="flex items-center gap-4">
            <Die value={game.lastMove?.roll ?? 1} rollId={game.lastMove?.id ?? 0} />
            <button
              type="button"
              onClick={() => setGame((g) => applyRoll(g, rollDie()))}
              disabled={!canRoll}
              data-game-sound
              className="flex-1 rounded-lg bg-primary px-4 py-3 font-semibold text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cpuTurn ? 'Computer is rolling...' : `Roll for ${current?.name ?? ''}`}
            </button>
          </div>

          <p className="min-h-10 text-sm leading-relaxed text-muted-foreground" aria-live="polite">
            {animating ? 'Moving...' : game.message}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={cpuOthers}
                onChange={(e) => reset(count, e.target.checked)}
                className="size-4 accent-primary"
              />
              Play against the computer
            </label>
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-lg border px-3 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
            >
              New game
            </button>
          </div>
        </>
      }
    />
  )
}

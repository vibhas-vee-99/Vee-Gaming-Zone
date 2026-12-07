'use client'

import { useEffect, useRef, useState } from 'react'
import { LADDERS, PLAYER_COLORS, SNAKES, coords, type Move, type Player } from '@/lib/game'
import { cn } from '@/lib/utils'
import { playSound } from '@/lib/game-sound'

const OFFSETS = [
  [-20, -16],
  [20, -16],
  [-20, 16],
  [20, 16],
]

function center(n: number): [number, number] {
  const { col, y } = coords(n)
  return [col * 10 + 5, y * 10 + 5]
}

const CELLS = Array.from({ length: 100 }, (_, i) => {
  const n = i + 1
  const { col, y } = coords(n)
  return { n, col, y }
})

function Ladders() {
  return (
    <>
      {Object.entries(LADDERS).map(([a, b]) => {
        const [x1, y1] = center(+a)
        const [x2, y2] = center(+b)
        const dx = x2 - x1
        const dy = y2 - y1
        const len = Math.hypot(dx, dy)
        const px = (-dy / len) * 2.2
        const py = (dx / len) * 2.2
        const rungs = Math.max(2, Math.floor(len / 4))
        return (
          <g key={a} stroke="var(--ladder)" strokeWidth={1} strokeLinecap="round">
            <line x1={x1 + px} y1={y1 + py} x2={x2 + px} y2={y2 + py} />
            <line x1={x1 - px} y1={y1 - py} x2={x2 - px} y2={y2 - py} />
            {Array.from({ length: rungs - 1 }, (_, k) => {
              const t = (k + 1) / rungs
              const cx = x1 + dx * t
              const cy = y1 + dy * t
              return <line key={k} x1={cx + px} y1={cy + py} x2={cx - px} y2={cy - py} strokeWidth={0.7} />
            })}
          </g>
        )
      })}
    </>
  )
}

function Snakes() {
  return (
    <>
      {Object.entries(SNAKES).map(([a, b]) => {
        const [hx, hy] = center(+a)
        const [tx, ty] = center(+b)
        const dx = tx - hx
        const dy = ty - hy
        const len = Math.hypot(dx, dy)
        const nx = -dy / len
        const ny = dx / len
        const w = Math.min(8, len / 4)
        const c1 = `${hx + dx * 0.33 + nx * w},${hy + dy * 0.33 + ny * w}`
        const c2 = `${hx + dx * 0.66 - nx * w},${hy + dy * 0.66 - ny * w}`
        const d = `M${hx},${hy} C${c1} ${c2} ${tx},${ty}`
        return (
          <g key={a}>
            <path d={d} fill="none" stroke="var(--snake-dark)" strokeWidth={3.4} strokeLinecap="round" />
            <path
              d={d}
              fill="none"
              stroke="var(--snake)"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeDasharray="1.2 1.6"
            />
            <circle cx={hx} cy={hy} r={2.4} fill="var(--snake-dark)" />
            <circle cx={hx - 0.8} cy={hy - 0.6} r={0.5} fill="var(--board-a)" />
            <circle cx={hx + 0.8} cy={hy - 0.6} r={0.5} fill="var(--board-a)" />
          </g>
        )
      })}
    </>
  )
}

type BoardProps = {
  players: Player[]
  lastMove: Move | null
  onAnimatingChange?: (animating: boolean) => void
}

export function Board({ players, lastMove, onAnimatingChange }: BoardProps) {
  const positionsKey = players.map((p) => p.pos).join(',')
  const [display, setDisplay] = useState(() => players.map((p) => p.pos))
  const [slidingIndex, setSlidingIndex] = useState<number | null>(null)
  const seenMove = useRef(lastMove?.id ?? 0)
  const notify = useRef(onAnimatingChange)
  notify.current = onAnimatingChange

  const moveId = lastMove?.id ?? 0

  useEffect(() => {
    const actual = positionsKey ? positionsKey.split(',').map(Number) : []
    if (!lastMove) {
      seenMove.current = 0
      setDisplay(actual)
      return
    }
    if (lastMove.id === seenMove.current) {
      setDisplay(actual)
      return
    }

    const { playerIndex, from, walkTo, final, id } = lastMove
    const timers: ReturnType<typeof setTimeout>[] = []
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms))
    const setMover = (pos: number) => setDisplay((d) => d.map((p, i) => (i === playerIndex ? pos : p)))

    notify.current?.(true)
    setDisplay(actual.map((p, i) => (i === playerIndex ? from : p)))

    let t = 420
    at(0, () => playSound('roll'))
    for (let step = from + 1; step <= walkTo; step++) {
      const pos = step
      at(t, () => { setMover(pos); playSound('step') })
      t += 180
    }
    if (final !== walkTo) {
      at(t + 150, () => {
        setSlidingIndex(playerIndex)
        playSound(final > walkTo ? 'climb' : 'slide')
        setMover(final)
      })
      t += 850
    }
    at(t, () => {
      seenMove.current = id
      if (final === 100) playSound('win')
      setSlidingIndex(null)
      setDisplay(actual)
      notify.current?.(false)
    })

    return () => {
      timers.forEach(clearTimeout)
      setSlidingIndex(null)
      notify.current?.(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moveId, positionsKey])

  return (
    <div
      className="relative aspect-square w-full max-w-[520px] overflow-hidden rounded-xl shadow-[0_0_0_6px_var(--card)]"
      role="img"
      aria-label={`Snakes and ladders board. ${players
        .map((p) => `${p.name} on ${p.pos === 0 ? 'start' : `square ${p.pos}`}`)
        .join(', ')}.`}
    >
      <div className="absolute inset-0 grid grid-cols-10 grid-rows-10">
        {CELLS.map(({ n, col, y }) => (
          <div
            key={n}
            style={{ gridColumn: col + 1, gridRow: y + 1 }}
            className={cn(
              'px-1 py-0.5 text-[clamp(8px,1.8vw,11px)] font-semibold text-board-ink',
              n === 100 ? 'bg-board-end text-primary-foreground' : (col + y) % 2 ? 'bg-board-b' : 'bg-board-a',
            )}
          >
            {n}
          </div>
        ))}
      </div>

      <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100" aria-hidden="true">
        <Ladders />
        <Snakes />
      </svg>

      {players.map((p, i) => {
        const pos = display[i] ?? 0
        if (pos === 0) return null
        const { col, y } = coords(pos)
        return (
          <div
            key={p.id}
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute flex size-[10%] items-center justify-center',
              slidingIndex === i
                ? 'transition-[left,top] duration-700 ease-in-out'
                : 'transition-[left,top] duration-150 ease-out',
            )}
            style={{
              left: `${col * 10}%`,
              top: `${y * 10}%`,
              transform: `translate(${OFFSETS[i][0]}%, ${OFFSETS[i][1]}%)`,
            }}
          >
            <span
              className="size-[52%] rounded-full border-2 border-foreground shadow-md"
              style={{ background: PLAYER_COLORS[i] }}
            />
          </div>
        )
      })}
    </div>
  )
}

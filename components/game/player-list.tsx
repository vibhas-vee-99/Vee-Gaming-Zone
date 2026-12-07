import { PLAYER_COLORS, type Player } from '@/lib/game'
import { cn } from '@/lib/utils'

type PlayerListProps = {
  players: Player[]
  activeIndex: number | null
}

export function PlayerList({ players, activeIndex }: PlayerListProps) {
  return (
    <ul className="flex flex-col gap-2">
      {players.map((p, i) => {
        return (
          <li
            key={p.id}
            aria-current={i === activeIndex ? 'true' : undefined}
            className={cn(
              'flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm',
              i === activeIndex
                ? 'border-foreground bg-secondary text-foreground'
                : 'border-transparent text-muted-foreground',
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5 font-semibold">
              <span className="size-3.5 shrink-0 rounded-full" style={{ background: PLAYER_COLORS[i] }} />
              <span className="truncate">{p.name}</span>
            </span>
            <span className="shrink-0">{p.pos ? `Square ${p.pos}` : 'Start'}</span>
          </li>
        )
      })}
    </ul>
  )
}

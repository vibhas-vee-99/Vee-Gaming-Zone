import { useId, useState, type CSSProperties } from 'react'
import { HOME, YARD, safe, teams, tokenDestination, tokenPoint, track, type Ludo } from '@/lib/ludo'

function teamStyle(team: typeof teams[number]): CSSProperties {
  return { '--ludo-team': team.color, '--ludo-team-light': team.tint } as CSSProperties
}

const corners = [[3, 0], [12, 0], [12, 9], [3, 9]]
const sockets = [[2, 2], [4, 2], [2, 4], [4, 4]]
const laneCells = [1, 2, 3, 4, 5]

function BoardArt({ game }: { game: Ludo }) {
  const finishId = useId()
  return <svg className="absolute inset-0 size-full" viewBox="0 0 15 15" aria-hidden="true">
    <defs>
      <linearGradient id={finishId} x2="100%" y2="100%">
        <stop offset="0%" stopColor="white" stopOpacity=".18" />
        <stop offset="44%" stopColor="white" stopOpacity=".03" />
        <stop offset="100%" stopColor="black" stopOpacity=".13" />
      </linearGradient>
    </defs>
    {teams.map((team, i) => {
      const seat = game.seats.find(seat => seat.team === i)
      const isActive = game.seats[game.turn].team === i
      const [x, y] = corners[i]
      return <g key={team.name} style={teamStyle(team)} data-active={isActive} data-occupied={!!seat}>
        <g transform={`rotate(${90 * i} 7.5 7.5)`}>
          <rect x=".1" y=".1" width="5.8" height="5.8" rx=".29" className="ludo-yard" />
          <rect x=".53" y=".53" width="4.94" height="4.94" rx=".45" className="ludo-yard-inlay" />
          <rect x=".56" y=".56" width="4.88" height="4.88" rx=".42" fill={`url(#${finishId})`} />
          <rect x=".69" y=".69" width="4.62" height="4.62" rx=".35" className="ludo-yard-detail" fill="none" />
          {sockets.map(([cx, cy]) => <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r=".66" className="ludo-yard-socket" />
            <circle cx={cx} cy={cy} r=".56" className="ludo-socket-edge" fill="none" />
          </g>)}
          {laneCells.map(cell => <rect key={cell} x={cell + .035} y="7.035" width=".93" height=".93" rx=".12" className="ludo-lane" />)}
          <path d="M6 6 L7.5 7.5 L6 9 Z" className="ludo-goal" />
          <path d="M6.13 6.32 L7.3 7.5 6.13 8.68" className="ludo-goal-edge" fill="none" />
          <path d="M3.3 7.5h.36m-.21-.22.21.22-.21.22" fill="none" className="ludo-marker"
            strokeWidth=".08" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        {seat && <text x={x} y={y + 1.23} textAnchor="middle" className="ludo-yard-name">{team.name}</text>}
      </g>
    })}
    {track.map(([x, y], i) => {
      const entry = i % 13 === 0
      return <g key={i} style={entry ? teamStyle(teams[Math.floor(i / 13)]) : undefined}>
        <rect x={x + .035} y={y + .035} width=".93" height=".93" rx=".12" className={entry ? 'ludo-lane' : 'ludo-track'}
          data-alternate={(x + y) % 2 === 1 || undefined} />
        {safe(i) && <path className="ludo-star" transform={`translate(${x + .5} ${y + .5})`}
          d="M0 -.31 .09 -.09 .32 -.09 .14 .065 .20 .29 0 .16 -.20 .29 -.14 .065 -.32 -.09 -.09 -.09Z" />}
      </g>
    })}
    <path d="M7.5 7.12 7.88 7.5 7.5 7.88 7.12 7.5Z" className="ludo-medallion" strokeWidth=".04" />
  </svg>
}

export function LudoBoard({ game, choices, choose }: { game: Ludo; choices: number[]; choose: (token: number) => void }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const [focused, setFocused] = useState<number | null>(null)
  const active = game.seats[game.turn]
  const preview = hovered ?? focused
  const highlight = preview !== null && choices.includes(preview) ? [preview] : choices
  const targets = new Map<string, { x: number; y: number }>()
  for (const token of highlight) {
    const destination = tokenDestination(active.tokens[token], game.die)
    if (destination === null) continue
    const [x, y] = tokenPoint(active.team, token, destination)
    targets.set(`${x}-${y}`, { x, y })
  }

  const pieces = game.seats.flatMap((seat, i) => seat.tokens.map((distance, token) => {
    const [x, y] = tokenPoint(seat.team, token, distance)
    return { seat: i, team: seat.team, token, x, y, distance }
  }))
  return <div className="ludo-board" role="group" aria-label="Ludo board">
    <BoardArt game={game} />
    {Array.from(targets, ([key, { x, y }]) => <span key={key} aria-hidden="true" className="ludo-destination"
      style={{ ...teamStyle(teams[active.team]), left: `${(x + .5) / 15 * 100}%`, top: `${(y + .5) / 15 * 100}%` }} />)}
    {pieces.map(piece => {
      const { seat, team, token, distance, x, y } = piece
      const stack = pieces.filter(p => p.x === x && p.y === y)
      const width = Math.ceil(Math.sqrt(stack.length))
      const index = stack.indexOf(piece)
      const dx = width > 1 ? (index % width + .5) / width - .5 : 0
      const dy = width > 1 ? (Math.floor(index / width) + .5) / Math.ceil(stack.length / width) - .5 : 0
      const playable = seat === game.turn && choices.includes(token)
      const location = distance === YARD ? 'in yard' : distance === HOME ? 'home' : 'on board'
      return <button type="button" key={team + '-' + token} data-game-sound disabled={!playable}
        aria-label={`${teams[team].name} token ${token + 1}, ${location}`} className="ludo-token"
        style={{ ...teamStyle(teams[team]), left: ((x + .5 + dx) / 15 * 100) + '%', top: ((y + .5 + dy) / 15 * 100) + '%',
          width: ((distance === YARD ? 7.6 : 5.8) / width) + '%', fontSize: (distance === YARD ? 3.1 : 2.6) / width + 'cqi' }}
        onPointerEnter={event => { if (playable && event.pointerType !== 'touch') setHovered(token) }}
        onPointerLeave={() => setHovered(null)}
        onFocus={() => setFocused(token)}
        onBlur={() => setFocused(null)}
        onClick={() => {
          setHovered(null)
          setFocused(null)
          choose(token)
        }}><span>{token + 1}</span></button>
    })}
  </div>
}

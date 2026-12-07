import type { CSSProperties } from 'react'
import { HOME, YARD, safe, teams, tokenPoint, track, type Ludo } from '@/lib/ludo'

function teamStyle(team: typeof teams[number]): CSSProperties {
  return { '--ludo-team': team.color, '--ludo-team-light': team.tint } as CSSProperties
}

function BoardArt() {
  return <svg className="absolute inset-0 size-full" viewBox="0 0 15 15" aria-hidden="true">
    {teams.map((team, i) => <g key={team.name} style={teamStyle(team)} transform={`rotate(${90 * i} 7.5 7.5)`}>
      <rect x=".08" y=".08" width="5.84" height="5.84" rx=".24" className="ludo-yard" strokeWidth=".04" />
      <rect x=".59" y=".59" width="4.82" height="4.82" rx=".52" className="ludo-yard-inlay" strokeWidth=".055" />
      <rect x=".74" y=".74" width="4.52" height="4.52" rx=".42" className="ludo-yard-detail" fill="none" strokeWidth=".025" />
      {[0, 1, 2, 3].map(id => <circle key={id} cx={2 + id % 2 * 2} cy={2 + Math.floor(id / 2) * 2}
        r=".62" className="ludo-yard-socket" strokeWidth=".045" />)}
      {[1, 2, 3, 4, 5].map(x => <rect key={x} x={x} y="7" width="1" height="1" className="ludo-lane" strokeWidth=".03" />)}
      <path d="M6 6 L7.5 7.5 L6 9 Z" className="ludo-goal" strokeWidth=".04" />
      <path d="M2.25 7.5h1.65m-.38-.3.38.3-.38.3" fill="none" className="ludo-marker"
        strokeWidth=".10" strokeLinecap="round" strokeLinejoin="round" />
    </g>)}
    {track.map(([x, y], i) => {
      const entry = i % 13 === 0
      return <g key={i} style={entry ? teamStyle(teams[Math.floor(i / 13)]) : undefined}>
        <rect x={x} y={y} width="1" height="1" className={entry ? 'ludo-lane' : 'ludo-track'}
          data-alternate={(x + y) % 2 === 1 || undefined} strokeWidth=".03" />
        {safe(i) && <path className="ludo-star" transform={`translate(${x + .5} ${y + .5})`}
          d="M0 -.31 .09 -.09 .32 -.09 .14 .065 .20 .29 0 .16 -.20 .29 -.14 .065 -.32 -.09 -.09 -.09Z" />}
      </g>
    })}
    <path d="M7.5 7.15 7.85 7.5 7.5 7.85 7.15 7.5Z" className="ludo-medallion" strokeWidth=".04" />
  </svg>
}

export function LudoBoard({ game, choices, choose }: { game: Ludo; choices: number[]; choose: (token: number) => void }) {
  const pieces = game.seats.flatMap((seat, i) => seat.tokens.map((distance, token) => {
    const [x, y] = tokenPoint(seat.team, token, distance)
    return { seat: i, team: seat.team, token, x, y, distance }
  }))
  return <div className="ludo-board" role="group" aria-label="Ludo board">
    <BoardArt />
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
        onClick={() => choose(token)}>{token + 1}</button>
    })}
  </div>
}

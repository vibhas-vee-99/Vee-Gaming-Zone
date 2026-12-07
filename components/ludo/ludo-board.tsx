import { HOME, YARD, safe, teams, tokenPoint, track, type Ludo } from '@/lib/ludo'

function BoardArt() {
  return <svg className="absolute inset-0 size-full" viewBox="0 0 15 15" aria-hidden="true">
    <rect width="15" height="15" fill="#fbf5e7" />
    {teams.map((team, i) => <g key={team.name} transform={`rotate(${90*i} 7.5 7.5)`}>
      <rect x=".08" y=".08" width="5.84" height="5.84" rx=".21" fill={team.tint} />
      <rect x=".67" y=".67" width="4.66" height="4.66" rx=".48" fill="#fffaf0" stroke={team.color} strokeWidth=".065" />
      {[0,1,2,3].map(id => <circle key={id} cx={2 + id % 2 * 2} cy={2 + Math.floor(id / 2) * 2} r=".53" fill={team.tint} />)}
      {[1,2,3,4,5].map(x => <rect key={x} x={x} y="7" width="1" height="1" fill={team.tint} stroke="#817d6c" strokeWidth=".025" />)}
      <path d="M6 6 L7.5 7.5 L6 9 Z" fill={team.color} />
      <path d="M2.25 7.5h1.65m-.38-.3.38.3-.38.3" fill="none" stroke={team.color} strokeWidth=".10" strokeLinecap="round" />
    </g>)}
    {track.map(([x,y], i) => {
      const entry = i % 13 === 0
      return <g key={i}>
        <rect x={x} y={y} width="1" height="1" fill={entry ? teams[Math.floor(i/13)].tint : 'var(--ludo-tile, #fffaf0)'} stroke="var(--ludo-line, #817d6c)" strokeWidth=".025" />
        {safe(i) && <text x={x+.5} y={y+.73} textAnchor="middle" fontSize=".72" fill={entry ? teams[Math.floor(i/13)].color : 'var(--ludo-star, #797763)'}>☆</text>}
      </g>
    })}
    <circle cx="7.5" cy="7.5" r=".30" fill="#fff5cf" />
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
        style={{ left: ((x + .5 + dx) / 15 * 100) + '%', top: ((y + .5 + dy) / 15 * 100) + '%',
          width: ((distance === YARD ? 7.6 : 5.8) / width) + '%', backgroundColor: teams[team].color, fontSize: (distance === YARD ? 3.1 : 2.6) / width + 'cqi' }}
        onClick={() => choose(token)}>{token + 1}</button>
    })}
  </div>
}

export const teams = [
  { name: 'Red', color: '#c44748', tint: '#efb6ac' },
  { name: 'Green', color: '#257c63', tint: '#a7d0b3' },
  { name: 'Gold', color: '#996410', tint: '#eacf8e' },
  { name: 'Blue', color: '#396ba0', tint: '#afcbe2' },
] as const

export type Point = [number, number]
export const HOME = 56
export const YARD = -1
export function rotate([x, y]: Point, quarter: number): Point {
  for (let i = 0; i < quarter; i++) [x, y] = [14 - y, x]
  return [x, y]
}
const firstQuarter: Point[] = [[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0]]
export const track = teams.flatMap((_, team) => firstQuarter.map(p => rotate(p, team)))
export const safe = (index: number) => index % 13 === 0 || index % 13 === 8
export const trackIndex = (team: number, distance: number) => (team * 13 + distance) % 52
export function tokenPoint(team: number, token: number, distance: number): Point {
  if (distance === YARD) return rotate([1.5 + (token % 2) * 2, 1.5 + Math.floor(token / 2) * 2], team)
  if (distance >= 51) return rotate([distance - 50, 7], team)
  return track[trackIndex(team, distance)]
}

export type Seat = { team: number; tokens: number[] }
type Cue = 'click' | 'step' | 'roll' | 'capture' | 'home' | 'win'
export type Ludo = {
  seats: Seat[]; turn: number; die: number; rolls: number
  phase: 'roll' | 'choose' | 'moving' | 'finished'
  moving: { token: number; destination: number } | null
  message: string; cue: Cue; event: number
}
export function newLudo(count: number): Ludo {
  const colors = count === 2 ? [0, 2] : Array.from({ length: count }, (_, i) => i)
  return {
    seats: colors.map(team => ({ team, tokens: Array(4).fill(YARD) })), turn: 0, die: 1, rolls: 0,
    phase: 'roll', moving: null, message: 'Red rolls first. Roll a six to leave the yard.', cue: 'click', event: 0,
  }
}
export function tokenDestination(from: number, die: number) {
  if (from === YARD) return die === 6 ? 0 : null
  return from + die <= HOME ? from + die : null
}
export function legalTokens(state: Ludo) {
  return state.seats[state.turn].tokens.flatMap((pos, i) => tokenDestination(pos, state.die) === null ? [] : [i])
}
function followingTurn(state: Ludo) {
  return state.die === 6 ? state.turn : (state.turn + 1) % state.seats.length
}
export function rollLudo(state: Ludo, die: number): Ludo {
  if (state.phase !== 'roll' || !Number.isInteger(die) || die < 1 || die > 6) return state
  const rolled = { ...state, die, rolls: state.rolls + 1, event: state.event + 1, cue: 'roll' as const }
  const name = teams[state.seats[state.turn].team].name
  if (!legalTokens(rolled).length) return {
    ...rolled, turn: followingTurn(rolled), message: `${name} rolled ${die}. No legal move.`,
  }
  return { ...rolled, phase: 'choose', message: `${name} rolled ${die}. Choose a highlighted token.` }
}
export function chooseToken(state: Ludo, token: number): Ludo {
  if (state.phase !== 'choose' || !legalTokens(state).includes(token)) return state
  const seat = state.seats[state.turn]
  return { ...state, phase: 'moving', moving: { token, destination: tokenDestination(seat.tokens[token], state.die)! },
    message: `${teams[seat.team].name} is moving token ${token + 1}.`, event: state.event + 1, cue: 'click' }
}
function opponentsAt(state: Ludo, distance: number) {
  const target = trackIndex(state.seats[state.turn].team, distance)
  if (distance >= 51 || safe(target)) return []
  return state.seats.flatMap((seat, i) => i === state.turn ? [] : seat.tokens.flatMap((p, token) =>
    p >= 0 && p <= 50 && trackIndex(seat.team, p) === target ? [{ seat: i, token }] : []))
}
export function computerToken(state: Ludo) {
  const seat = state.seats[state.turn]
  function score(token: number) {
    const from = seat.tokens[token]
    const to = tokenDestination(from, state.die)!
    if (to === HOME) return 300
    if (opponentsAt(state, to).length) return 200
    if (from === YARD) return 100
    return to
  }
  return legalTokens(state).sort((a, b) => score(b) - score(a))[0]
}
export function stepLudo(state: Ludo): Ludo {
  if (state.phase !== 'moving' || !state.moving) return state
  const { token, destination: end } = state.moving
  const seats = state.seats.map(seat => ({ ...seat, tokens: [...seat.tokens] }))
  const seat = seats[state.turn]
  seat.tokens[token]++
  const moved = { ...state, seats, cue: 'step' as const, event: state.event + 1 }
  if (seat.tokens[token] < end) return moved
  const name = teams[seat.team].name
  const captured = opponentsAt(state, end)
  for (const hit of captured) seats[hit.seat].tokens[hit.token] = YARD
  if (seat.tokens.every(p => p === HOME)) return { ...moved, moving: null, phase: 'finished', cue: 'win', message: `${name} wins! All four tokens are home.` }
  let message = end === HOME ? `${name} brought a token home.` : `${name} moved token ${token + 1}.`
  if (captured.length) message = `${name} captured ${captured.length === 1 ? 'a token' : captured.length + ' tokens'}.`
  if (state.die === 6) message += ' Roll again.'
  return { ...moved, moving: null, phase: 'roll', turn: followingTurn(state), message,
    cue: captured.length ? 'capture' : end === HOME ? 'home' : 'step' }
}

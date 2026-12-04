export const SNAKES: Record<number, number> = {
  16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78,
}
export const LADDERS: Record<number, number> = {
  4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100,
}
export const PLAYER_COLORS = ['var(--p1)', 'var(--p2)', 'var(--p3)', 'var(--p4)']
export const MAX_PLAYERS = 4
export const MIN_PLAYERS = 2

export type Player = {
  id: string
  name: string
  pos: number
  isCpu?: boolean
}

export type Move = {
  id: number
  playerIndex: number
  roll: number
  from: number
  walkTo: number
  final: number
  kind: 'ladder' | 'snake' | 'overshoot' | 'normal'
}

export type GameStatus = 'lobby' | 'playing' | 'finished'

export type GameState = {
  status: GameStatus
  players: Player[]
  turn: number
  winner: number | null
  lastMove: Move | null
  message: string
}

export function coords(n: number) {
  const i = n - 1
  const row = Math.floor(i / 10)
  const col = row % 2 === 0 ? i % 10 : 9 - (i % 10)
  return { col, y: 9 - row }
}

export function rollDie() {
  return 1 + Math.floor(Math.random() * 6)
}

export function applyRoll(state: GameState, roll: number): GameState {
  if (state.status !== 'playing') return state
  const playerIndex = state.turn
  const player = state.players[playerIndex]
  const from = player.pos
  let walkTo = from
  let final = from
  let kind: Move['kind'] = 'normal'
  let message = `${player.name} rolled ${roll}.`

  if (from + roll > 100) {
    kind = 'overshoot'
    message += ` Needs exactly ${100 - from} to win.`
  } else {
    walkTo = from + roll
    final = LADDERS[walkTo] ?? SNAKES[walkTo] ?? walkTo
    if (final > walkTo) {
      kind = 'ladder'
      message += ` Ladder! Climbs ${walkTo} to ${final}.`
    } else if (final < walkTo) {
      kind = 'snake'
      message += ` Snake! Slides ${walkTo} to ${final}.`
    }
  }

  const players = state.players.map((p, i) => (i === playerIndex ? { ...p, pos: final } : p))
  const move: Move = {
    id: (state.lastMove?.id ?? 0) + 1,
    playerIndex,
    roll,
    from,
    walkTo,
    final,
    kind,
  }

  if (final === 100) {
    return {
      ...state,
      players,
      status: 'finished',
      winner: playerIndex,
      lastMove: move,
      message: `${message} ${player.name} wins!`,
    }
  }

  const turn = roll === 6 ? playerIndex : (playerIndex + 1) % players.length
  if (roll === 6) message += ' Rolled a 6, goes again.'
  return { ...state, players, turn, lastMove: move, message }
}

export function startGame(players: Player[]): GameState {
  return {
    status: 'playing',
    players: players.map((p) => ({ ...p, pos: 0 })),
    turn: 0,
    winner: null,
    lastMove: null,
    message: `${players[0]?.name ?? 'Player 1'}, roll to start. Land exactly on 100 to win.`,
  }
}

export function animationDuration(move: Move | null) {
  if (!move) return 0
  const steps = move.walkTo - move.from
  return 450 + steps * 180 + (move.final !== move.walkTo ? 850 : 0)
}

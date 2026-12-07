import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js'

export type Mode = 'local' | 'computer'
export type Promotion = 'q' | 'r' | 'b' | 'n'
export type InputMove = { from: Square; to: Square; promotion?: Promotion }
export type Match = {
  mode: Mode
  names: Record<Color, string>
  history: InputMove[]
  turn: Color
  minutes: number
  remaining: Record<Color, number>
  since: number
  result: string | null
  drawn: boolean
}

export const opposite = (side: Color): Color => side === 'w' ? 'b' : 'w'
export const sideName = (side: Color) => side === 'w' ? 'White' : 'Black'

export function startMatch(mode: Mode, white: string, black: string, minutes: number, now: number): Match {
  return {
    mode, names: { w: white.trim() || 'White', b: mode === 'computer' ? 'Computer' : black.trim() || 'Black' },
    history: [], turn: 'w', minutes, remaining: { w: minutes * 60000, b: minutes * 60000 }, since: now, result: null, drawn: false,
  }
}

export function position(history: InputMove[]) {
  const game = new Chess()
  for (const move of history) game.move(move)
  return game
}

export function timeLeft(match: Match, side: Color, now: number) {
  const running = match.minutes > 0 && !match.result && match.turn === side
  return Math.max(0, match.remaining[side] - (running ? Math.max(0, now - match.since) : 0))
}

// Material is evaluated for the side with time left. Opposing pieces can
// sometimes block their own king's escape, making a minor-piece mate possible.
export function hasMatingMaterial(game: Chess, side: Color) {
  const board = game.board().flat().filter(piece => piece !== null)
  const own = board.filter(piece => piece.color === side && piece.type !== 'k')
  if (!own.length) return false
  if (own.some(piece => ['p', 'r', 'q'].includes(piece.type))) return true
  if (own.some(piece => piece.type === 'n')) {
    return own.length > 1 || board.some(piece => piece.color !== side && !['k', 'q'].includes(piece.type))
  }
  const bishopSquares = board.filter(piece => piece.type === 'b').map(piece => game.squareColor(piece.square))
  return new Set(bishopSquares).size > 1 || board.some(piece => piece.type === 'p' || piece.type === 'n')
}

export function checkClock(match: Match, now: number): Match {
  if (match.result || !match.minutes || timeLeft(match, match.turn, now) > 0) return match
  const winner = opposite(match.turn)
  const drawn = !hasMatingMaterial(position(match.history), winner)
  const result = drawn ? 'Draw on time · insufficient mating material' : `${match.names[winner]} wins on time`
  return { ...match, remaining: { ...match.remaining, [match.turn]: 0 }, result, drawn }
}

export function changeClock(match: Match, minutes: number, now: number): Match {
  const checked = checkClock(match, now)
  if (checked.result) return checked
  return { ...match, minutes, remaining: { w: minutes * 60000, b: minutes * 60000 }, since: now }
}

export function playMove(match: Match, move: InputMove, now: number): Match {
  const checked = checkClock(match, now)
  if (checked.result) return checked
  const game = position(match.history)
  game.move(move)
  let result = null
  const mate = game.isCheckmate()
  if (mate) result = `${match.names[match.turn]} wins by checkmate`
  else if (game.isStalemate()) result = 'Draw by stalemate'
  else if (game.isInsufficientMaterial()) result = 'Draw by insufficient material'
  else if (game.isThreefoldRepetition()) result = 'Draw by repetition'
  else if (game.isDrawByFiftyMoves()) result = 'Draw by the fifty-move rule'
  return {
    ...match, turn: game.turn(), history: [...match.history, move], since: now, result, drawn: !!result && !mate,
    remaining: { ...match.remaining, [match.turn]: timeLeft(match, match.turn, now) },
  }
}

const value: Record<PieceSymbol, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 }

function moveScore(move: Move) {
  if (move.san.endsWith('#')) return 100000
  const center = (s: Square) => 7 - Math.abs(s.charCodeAt(0) - 100.5) - Math.abs(Number(s[1]) - 4.5)
  const development = (center(move.to) - center(move.from)) * (move.piece === 'k' ? -2 : 3)
  return development + (move.captured ? value[move.captured] : 0)
    + (move.promotion ? value[move.promotion] - value.p : 0)
    + (move.isKingsideCastle() || move.isQueensideCastle() ? 28 : 0)
    + (move.san.endsWith('+') ? 8 : 0)
}

// Score each legal move against the opponent's strongest immediate reply.
export function computerMove(fen: string): InputMove | null {
  const game = new Chess(fen)
  let best: Move | null = null
  let highest = -Infinity
  for (const candidate of game.moves({ verbose: true })) {
    game.move(candidate)
    const replies = game.moves({ verbose: true })
    const reply = replies.length ? Math.max(...replies.map(moveScore)) : 0
    const score = moveScore(candidate) - reply + Math.random() * 1.5
    game.undo()
    if (score > highest) { highest = score; best = candidate }
  }
  return best && { from: best.from, to: best.to, promotion: best.promotion as Promotion | undefined }
}

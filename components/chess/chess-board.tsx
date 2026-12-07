import type { Chess, Color, Move, PieceSymbol, Square } from 'chess.js'
import { useId } from 'react'
import { ChessPieceDefinitions } from './chess-pieces'

export const pieceNames: Record<PieceSymbol, string> = {
  k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn',
}

type Props = {
  game: Chess
  facing: Color
  selected: Square | null
  moves: Move[]
  last?: { from: Square; to: Square }
  enabled: boolean
  onSquare: (square: Square) => void
}

export function ChessBoard({ game, facing, selected, moves, last, enabled, onSquare }: Props) {
  const piecesId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const ranks = facing === 'w' ? '87654321' : '12345678'
  const files = facing === 'w' ? 'abcdefgh' : 'hgfedcba'
  return (
    <div className="chess-board" role="group" aria-label={`Chessboard, ${facing === 'w' ? 'White' : 'Black'} at the bottom`}>
      <ChessPieceDefinitions id={piecesId} />
      {[...ranks].flatMap((rank, row) => [...files].map((file, col) => {
        const square = (file + rank) as Square
        const piece = game.get(square)
        const target = moves.some(move => move.to === square)
        const check = piece?.type === 'k' && piece.color === game.turn() && game.isCheck()
        const label = piece ? `${piece.color === 'w' ? 'White' : 'Black'} ${pieceNames[piece.type]}` : 'empty'
        return (
          <button key={square} type="button" data-game-sound disabled={!enabled} onClick={() => onSquare(square)}
            className="chess-square" data-tone={(row + col) % 2 ? 'dark' : 'light'}
            data-last={square === last?.from || square === last?.to} data-check={check || undefined}
            aria-pressed={selected === square} aria-label={`${square}, ${label}${target ? ', legal move' : ''}`}>
            {col === 0 && <span aria-hidden="true" className="chess-rank">{rank}</span>}
            {row === 7 && <span aria-hidden="true" className="chess-file">{file}</span>}
            {piece && <svg aria-hidden="true" focusable="false" className="chess-piece" viewBox="0 0 64 64">
              <use href={`#${piecesId}${piece.color}${piece.type}`} />
            </svg>}
            {target && <span aria-hidden="true" className={piece ? 'chess-capture' : 'chess-target'} />}
          </button>
        )
      }))}
    </div>
  )
}

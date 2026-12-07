import type { Metadata } from 'next'
import { ChessGame } from '@/components/chess/chess-game'
import { GameShell } from '@/components/game/game-shell'

export const metadata: Metadata = {
  title: 'Chess | Vee Gaming Zone',
  description: 'Play chess against a friend on one device or challenge the computer, with optional clocks.',
}

export default function ChessPage() {
  return <GameShell game="chess"><ChessGame /></GameShell>
}

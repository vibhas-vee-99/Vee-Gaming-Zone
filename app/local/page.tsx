import type { Metadata } from 'next'
import { GameShell } from '@/components/game/game-shell'
import { LocalGame } from '@/components/game/local-game'

export const metadata: Metadata = { title: 'Play on this device | Snakes & Ladders' }

export default function LocalPage() {
  return (
    <GameShell>
      <LocalGame />
    </GameShell>
  )
}

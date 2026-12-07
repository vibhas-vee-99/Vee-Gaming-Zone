import type { Metadata } from 'next'
import { GameShell } from '@/components/game/game-shell'
import { LudoGame } from '@/components/ludo/ludo-game'

export const metadata: Metadata = { title: 'Ludo | Vee Gaming Zone' }

export default function LudoPage() {
  return <GameShell game="ludo"><LudoGame /></GameShell>
}

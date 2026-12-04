import type { Metadata } from 'next'
import { GameShell } from '@/components/game/game-shell'
import { OnlineRoom } from '@/components/game/online-room'

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params
  return { title: `Room ${code.toUpperCase()} | Snakes & Ladders` }
}

export default async function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  return (
    <GameShell>
      <OnlineRoom code={code.toUpperCase()} />
    </GameShell>
  )
}

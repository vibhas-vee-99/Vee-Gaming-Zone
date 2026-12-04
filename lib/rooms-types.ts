import type { GameState } from '@/lib/game'

export type StoredRoom = {
  game: GameState
  hostId: string
  tokens: Record<string, string>
  lastMoveAt: number
}

export type PublicRoom = {
  code: string
  game: GameState
  hostId: string
  version: number
}

export type Session = { playerId: string; token: string }

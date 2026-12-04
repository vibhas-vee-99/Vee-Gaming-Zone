import 'server-only'
import { randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { rooms } from '@/lib/db/schema'
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  animationDuration,
  applyRoll,
  rollDie,
  startGame,
  type GameState,
} from '@/lib/game'
import type { PublicRoom, Session, StoredRoom } from '@/lib/rooms-types'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 5
export const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{5}$/

export class RoomError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

function makeCode() {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  return code
}

export function normalizeCode(raw: unknown) {
  const code = String(raw ?? '').trim().toUpperCase()
  if (!CODE_PATTERN.test(code)) throw new RoomError(400, 'That room code is not valid.')
  return code
}

export function normalizeName(raw: unknown) {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim()
  if (name.length < 1 || name.length > 16) throw new RoomError(400, 'Name must be 1 to 16 characters.')
  return name
}

function toPublic(code: string, stored: StoredRoom, version: number): PublicRoom {
  return { code, game: stored.game, hostId: stored.hostId, version }
}

function verify(stored: StoredRoom, session: Partial<Session>) {
  const expected = session.playerId ? stored.tokens[session.playerId] : undefined
  if (!expected || typeof session.token !== 'string') throw new RoomError(403, 'You are not in this room.')
  const a = Buffer.from(expected)
  const b = Buffer.from(session.token)
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new RoomError(403, 'You are not in this room.')
  return session.playerId as string
}

async function load(code: string) {
  const [row] = await db.select().from(rooms).where(eq(rooms.code, code)).limit(1)
  if (!row) throw new RoomError(404, 'Room not found. Check the code and try again.')
  return row
}

async function mutate(code: string, fn: (stored: StoredRoom) => StoredRoom) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await load(code)
    const next = fn(row.state)
    const updated = await db
      .update(rooms)
      .set({ state: next, version: row.version + 1, updatedAt: sql`now()` })
      .where(and(eq(rooms.code, code), eq(rooms.version, row.version)))
      .returning({ version: rooms.version })
    if (updated.length) return toPublic(code, next, updated[0].version)
  }
  throw new RoomError(409, 'The room is busy. Please try again.')
}

export async function getRoom(code: string) {
  const row = await load(code)
  return toPublic(code, row.state, row.version)
}

export async function createRoom(name: string) {
  const playerId = randomUUID()
  const token = randomBytes(24).toString('hex')
  const game: GameState = {
    status: 'lobby',
    players: [{ id: playerId, name, pos: 0 }],
    turn: 0,
    winner: null,
    lastMove: null,
    message: 'Waiting for players to join.',
  }
  const stored: StoredRoom = { game, hostId: playerId, tokens: { [playerId]: token }, lastMoveAt: 0 }

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = makeCode()
    const inserted = await db
      .insert(rooms)
      .values({ code, state: stored })
      .onConflictDoNothing()
      .returning({ code: rooms.code })
    if (inserted.length) {
      return { room: toPublic(code, stored, 0), session: { playerId, token } satisfies Session }
    }
  }
  throw new RoomError(500, 'Could not create a room. Please try again.')
}

export async function joinRoom(code: string, name: string) {
  const playerId = randomUUID()
  const token = randomBytes(24).toString('hex')
  const room = await mutate(code, (stored) => {
    if (stored.game.status !== 'lobby') throw new RoomError(409, 'This game has already started.')
    if (stored.game.players.length >= MAX_PLAYERS) throw new RoomError(409, 'This room is full.')
    const taken = stored.game.players.some((p) => p.name.toLowerCase() === name.toLowerCase())
    if (taken) throw new RoomError(409, 'Someone in this room already has that name.')
    return {
      ...stored,
      tokens: { ...stored.tokens, [playerId]: token },
      game: {
        ...stored.game,
        players: [...stored.game.players, { id: playerId, name, pos: 0 }],
        message: `${name} joined the room.`,
      },
    }
  })
  return { room, session: { playerId, token } satisfies Session }
}

export async function startRoom(code: string, session: Partial<Session>) {
  return mutate(code, (stored) => {
    const playerId = verify(stored, session)
    if (playerId !== stored.hostId) throw new RoomError(403, 'Only the host can start the game.')
    if (stored.game.status === 'playing') throw new RoomError(409, 'The game is already running.')
    if (stored.game.players.length < MIN_PLAYERS) throw new RoomError(409, 'You need at least 2 players.')
    return { ...stored, game: startGame(stored.game.players), lastMoveAt: 0 }
  })
}

export async function rollInRoom(code: string, session: Partial<Session>) {
  return mutate(code, (stored) => {
    const playerId = verify(stored, session)
    const { game } = stored
    if (game.status !== 'playing') throw new RoomError(409, 'The game is not running.')
    if (game.players[game.turn]?.id !== playerId) throw new RoomError(409, 'It is not your turn.')
    if (Date.now() - stored.lastMoveAt < animationDuration(game.lastMove) - 150) {
      throw new RoomError(429, 'Wait for the last move to finish.')
    }
    return { ...stored, game: applyRoll(game, rollDie()), lastMoveAt: Date.now() }
  })
}

import { handle, readJson } from '@/lib/api'
import { RoomError, joinRoom, normalizeCode, normalizeName, rollInRoom, startRoom } from '@/lib/rooms'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ code: string; action: string }> },
) {
  const { code: rawCode, action } = await params
  return handle(async () => {
    const code = normalizeCode(rawCode)
    const body = await readJson(req)
    const session = {
      playerId: typeof body.playerId === 'string' ? body.playerId : undefined,
      token: typeof body.token === 'string' ? body.token : undefined,
    }
    switch (action) {
      case 'join':
        return joinRoom(code, normalizeName(body.name))
      case 'start':
        return startRoom(code, session)
      case 'roll':
        return rollInRoom(code, session)
      default:
        throw new RoomError(404, 'Unknown action.')
    }
  })
}

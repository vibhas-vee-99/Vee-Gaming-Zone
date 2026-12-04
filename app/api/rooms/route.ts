import { handle, readJson } from '@/lib/api'
import { createRoom, normalizeName } from '@/lib/rooms'

export async function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req)
    return createRoom(normalizeName(body.name))
  })
}

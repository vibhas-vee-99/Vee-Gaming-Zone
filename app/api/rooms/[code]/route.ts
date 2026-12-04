import { handle } from '@/lib/api'
import { getRoom, normalizeCode } from '@/lib/rooms'

export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  return handle(() => getRoom(normalizeCode(code)))
}

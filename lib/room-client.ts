import type { PublicRoom, Session } from '@/lib/rooms-types'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export async function api<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'Something went wrong.')
  return data as T
}

export type RoomWithSession = { room: PublicRoom; session: Session }

const key = (code: string) => `sl-session-${code}`

export function saveSession(code: string, session: Session) {
  try {
    localStorage.setItem(key(code), JSON.stringify(session))
  } catch {}
}

export function loadSession(code: string): Session | null {
  try {
    const raw = localStorage.getItem(key(code))
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

export function loadName() {
  try {
    return localStorage.getItem('sl-name') ?? ''
  } catch {
    return ''
  }
}

export function saveName(name: string) {
  try {
    localStorage.setItem('sl-name', name)
  } catch {}
}

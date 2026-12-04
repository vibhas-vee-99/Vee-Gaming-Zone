import { integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import type { StoredRoom } from '@/lib/rooms-types'

export const rooms = pgTable('rooms', {
  code: text('code').primaryKey(),
  state: jsonb('state').$type<StoredRoom>().notNull(),
  version: integer('version').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

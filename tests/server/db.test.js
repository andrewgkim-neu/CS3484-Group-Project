// The SQLite database layer (server/db). Every test uses a fresh in-memory
// database, so nothing touches server/data/alumnu.db.

import { beforeEach, describe, expect, it } from 'vitest'
import {
  createSchema,
  loadSeedData,
  openDatabase,
  readAll,
  readUsers,
  seedDatabase,
  verifyPassword,
} from '../../server/db/index.js'

function freshDb(data) {
  const db = openDatabase(':memory:')
  createSchema(db)
  if (data !== null) seedDatabase(db, data)
  return db
}

const count = (db, table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n

/** What the fake API would hand out: no passwords, students always have a dismissed list. */
function expectedFromSeed(seed) {
  return {
    ...seed,
    users: seed.users.map(({ password: _password, ...user }) =>
      user.role === 'student' ? { dismissedSuggestions: [], ...user } : user,
    ),
  }
}

describe('seeding from src/data', () => {
  let db
  beforeEach(() => {
    db = freshDb()
  })

  it('reads back exactly the mock data that went in (minus passwords)', () => {
    expect(readAll(db)).toEqual(expectedFromSeed(loadSeedData()))
  })

  it('stores password hashes, never plain text', () => {
    const rows = db.prepare('SELECT email, password_hash FROM users').all()
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) {
      expect(row.password_hash).toMatch(/^scrypt\$[0-9a-f]+\$[0-9a-f]+$/)
      expect(verifyPassword('password', row.password_hash)).toBe(true)
      expect(verifyPassword('wrong', row.password_hash)).toBe(false)
    }
    expect(readUsers(db).some((u) => 'password' in u || 'passwordHash' in u)).toBe(false)
  })

  it('round-trips optional fields the seed files leave out', () => {
    const seed = loadSeedData()
    const student = seed.users.find((u) => u.role === 'student')
    const alum = seed.users.find((u) => u.role === 'alumni')
    student.degree = "Bachelor's"
    student.settings = { profileVisible: false, timeZone: 'UTC' }
    student.dismissedSuggestions = [alum.id]

    const back = readUsers(freshDb(seed)).find((u) => u.id === student.id)
    expect(back.degree).toBe("Bachelor's")
    expect(back.settings).toEqual({ profileVisible: false, timeZone: 'UTC' })
    expect(back.dismissedSuggestions).toEqual([alum.id])
  })

  it('saves nothing if any row is invalid', () => {
    const seed = loadSeedData()
    seed.posts.push({ ...seed.posts[0], id: 'p_bad', authorId: 'nobody' })
    const db = freshDb(null)
    expect(() => seedDatabase(db, seed)).toThrow(/FOREIGN KEY/)
    expect(count(db, 'users')).toBe(0)
    expect(count(db, 'posts')).toBe(0)
  })
})

describe('constraints', () => {
  let db
  beforeEach(() => {
    db = freshDb()
  })

  const insertUser = (fields) => {
    const row = {
      id: 'x1',
      role: 'student',
      email: 'new.person@northeastern.edu',
      password_hash: 'scrypt$00$00',
      created_at: '2026-12-01T00:00:00.000Z',
      ...fields,
    }
    const cols = Object.keys(row)
    db.prepare(
      `INSERT INTO users (${cols.join(', ')}) VALUES (${cols.map((c) => `:${c}`).join(', ')})`,
    ).run(row)
  }

  it('accepts a valid new user', () => {
    expect(() => insertUser({})).not.toThrow()
  })

  it('rejects an unknown role', () => {
    expect(() => insertUser({ role: 'admin' })).toThrow(/CHECK/)
  })

  it('rejects a duplicate email, ignoring case', () => {
    expect(() => insertUser({ email: 'ALEX.CHEN@northeastern.edu' })).toThrow(/UNIQUE/)
  })

  it('rejects an invalid networking status, and any status on a student', () => {
    expect(() => insertUser({ role: 'alumni', networking_status: 'busy' })).toThrow(/CHECK/)
    expect(() => insertUser({ networking_status: 'open_to_chat' })).toThrow(/CHECK/)
  })

  it('rejects a post whose author does not exist', () => {
    expect(() =>
      db
        .prepare(
          "INSERT INTO posts (id, author_id, type, title, body, created_at) VALUES ('p-orphan', 'nobody', 'advice', 't', 'b', 'now')",
        )
        .run(),
    ).toThrow(/FOREIGN KEY/)
  })

  it('rejects a meeting that ends before it starts', () => {
    expect(() =>
      db
        .prepare(
          `INSERT INTO meetings (id, alumni_id, student_id, start_at, end_at, created_at)
           VALUES ('mt9', 'a1', 's1', '2026-12-05T10:00:00.000Z', '2026-12-05T09:00:00.000Z', 'now')`,
        )
        .run(),
    ).toThrow(/CHECK/)
  })

  it('rejects an unknown invite status', () => {
    expect(() =>
      db.prepare("UPDATE coffee_invites SET status = 'maybe' WHERE message_id = 'm22'").run(),
    ).toThrow(/CHECK/)
  })
})

describe('deleting an account', () => {
  it("removes the user's posts, meetings and whole conversations, like deleteAccount()", () => {
    const db = freshDb()
    const before = readAll(db)
    const userId = 's1'

    db.prepare('DELETE FROM users WHERE id = ?').run(userId)
    const after = readAll(db)

    expect(after.users.map((u) => u.id)).toEqual(
      before.users.filter((u) => u.id !== userId).map((u) => u.id),
    )
    expect(after.conversations).toEqual(
      before.conversations.filter((c) => !c.participantIds.includes(userId)),
    )
    expect(after.meetings).toEqual(
      before.meetings.filter((m) => m.alumniId !== userId && m.studentId !== userId),
    )
    expect(after.posts).toEqual(before.posts)
    // No orphaned detail rows left behind.
    expect(count(db, 'messages')).toBe(after.conversations.flatMap((c) => c.messages).length)
    expect(count(db, 'coffee_invites') + count(db, 'referral_requests')).toBe(
      after.conversations.flatMap((c) => c.messages).filter((m) => m.invite || m.referral).length,
    )
  })
})

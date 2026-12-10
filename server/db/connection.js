// Opening the SQLite database.
//
// Uses node:sqlite, which is built into Node (22.13+), so there is nothing to
// install. The database is a single file, server/data/alumnu.db by default;
// create it with `npm run db:reset`.

import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'

export const DEFAULT_DB_PATH = join(import.meta.dirname, '..', 'data', 'alumnu.db')
const SCHEMA_PATH = join(import.meta.dirname, 'schema.sql')

/**
 * Open a database connection. Pass ':memory:' for a throwaway in-memory
 * database (handy in tests).
 * @param {string} [file]
 * @returns {DatabaseSync}
 */
export function openDatabase(file = DEFAULT_DB_PATH) {
  const db = new DatabaseSync(file)
  // SQLite leaves foreign key checks off unless asked, per connection.
  db.exec('PRAGMA foreign_keys = ON')
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL')
  return db
}

/** Create every table, index and trigger in an empty database. */
export function createSchema(db) {
  db.exec(readFileSync(SCHEMA_PATH, 'utf8'))
}

/**
 * Run `fn` inside a transaction: all of its writes are saved together, or
 * none are if it throws.
 * @template T
 * @param {DatabaseSync} db
 * @param {() => T} fn
 * @returns {T}
 */
export function transaction(db, fn) {
  db.exec('BEGIN')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

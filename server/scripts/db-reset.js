// npm run db:reset
//
// Deletes the database file (if any), recreates every table, and loads the
// mock data from src/data/*.json. Safe to run as often as you like.

import { mkdirSync, rmSync } from 'node:fs'
import { dirname } from 'node:path'
import { DEFAULT_DB_PATH, createSchema, openDatabase, seedDatabase } from '../db/index.js'

const file = process.argv[2] ?? DEFAULT_DB_PATH

mkdirSync(dirname(file), { recursive: true })
for (const suffix of ['', '-wal', '-shm']) rmSync(file + suffix, { force: true })

const db = openDatabase(file)
createSchema(db)
seedDatabase(db)

const tables = db
  .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name")
  .all()
  .map((t) => t.name)
console.log(`Created ${file}\n`)
for (const name of tables) {
  const { n } = db.prepare(`SELECT COUNT(*) AS n FROM "${name}"`).get()
  console.log(`  ${name.padEnd(26)} ${n}`)
}
db.close()

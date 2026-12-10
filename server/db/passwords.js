// Password hashing with scrypt (built into node:crypto).
//
// The database never stores plain-text passwords. Each hash has its own random
// salt and is stored as 'scrypt$<salt hex>$<hash hex>'.

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const KEY_LENGTH = 64

/** @param {string} password */
export function hashPassword(password) {
  const salt = randomBytes(16)
  const hash = scryptSync(String(password), salt, KEY_LENGTH)
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`
}

/**
 * True if `password` matches a hash made by hashPassword().
 * @param {string} password
 * @param {string} stored
 */
export function verifyPassword(password, stored) {
  const [scheme, saltHex, hashHex] = String(stored).split('$')
  if (scheme !== 'scrypt' || !saltHex || !hashHex) return false
  const expected = Buffer.from(hashHex, 'hex')
  const actual = scryptSync(String(password), Buffer.from(saltHex, 'hex'), expected.length)
  return timingSafeEqual(actual, expected)
}

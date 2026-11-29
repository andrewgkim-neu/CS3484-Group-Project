// Runs before every test file (configured in vite.config.js).

import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

// Freeze "now" so date-based logic (upcoming slots, timeAgo) gives the same
// results no matter when the tests run. Only Date is faked; timers stay real.
export const TEST_NOW = '2026-11-19T12:00:00.000Z'

beforeEach(async () => {
  // Imported here, not at the top, so a test file's vi.mock() of an API
  // module (e.g. chat-send-failure.test.jsx) also applies to the app.
  const { resetMockData } = await import('../src/api')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(TEST_NOW))
  localStorage.clear() // logs everyone out
  resetMockData() // back to the JSON seed data
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

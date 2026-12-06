import { describe, expect, it } from 'vitest'
import {
  MAX_AI_CALLS_PER_HOUR,
  RATE_LIMIT_WINDOW_MS,
  checkRateLimit,
  consumeRateLimit,
  resetRateLimit,
} from '#/features/ai/rate-limit'

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear() {
      map.clear()
    },
    getItem(key) {
      return map.get(key) ?? null
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null
    },
    removeItem(key) {
      map.delete(key)
    },
    setItem(key, value) {
      map.set(key, value)
    },
  }
}

describe('rate-limit lokal AI', () => {
  it('mengizinkan 30 panggilan per jam lalu menolak panggilan ke-31 dengan pesan manusia', () => {
    const storage = createMemoryStorage()
    const baseTime = 1_700_000_000_000

    for (let i = 0; i < MAX_AI_CALLS_PER_HOUR; i += 1) {
      const status = consumeRateLimit({ storage, now: baseTime + i * 1000 })
      expect(status.allowed).toBe(true)
      expect(status.used).toBe(i + 1)
    }

    const blocked = consumeRateLimit({
      storage,
      now: baseTime + MAX_AI_CALLS_PER_HOUR * 1000,
    })
    expect(blocked.allowed).toBe(false)
    expect(blocked.remaining).toBe(0)
    expect(blocked.message).toContain('30')
    expect(blocked.message).toContain('menit')

    const partialExpiry = checkRateLimit({
      storage,
      now: baseTime + RATE_LIMIT_WINDOW_MS + 1000,
    })
    expect(partialExpiry.allowed).toBe(true)
    expect(partialExpiry.used).toBe(28)

    const afterWindow = checkRateLimit({
      storage,
      now: baseTime + RATE_LIMIT_WINDOW_MS + 35_000,
    })
    expect(afterWindow.allowed).toBe(true)
    expect(afterWindow.used).toBe(0)

    resetRateLimit(storage)
    expect(checkRateLimit({ storage, now: baseTime }).used).toBe(0)
  })
})

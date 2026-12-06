export const AI_RATE_LIMIT_KEY = 'untungporsi.ai.rate.v1'
export const AI_RATE_LIMIT_EVENT = 'untungporsi:ai-rate-limit-change'
export const MAX_AI_CALLS_PER_HOUR = 30
export const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000

export type RateLimitStatus = {
  used: number
  remaining: number
  limit: number
  allowed: boolean
  resetInMinutes: number
  message: string | null
}

type RateLimitOptions = {
  storage?: Storage | null
  now?: number
  limit?: number
  windowMs?: number
}

function getBrowserStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function readTimestamps(
  storage: Storage | null,
  now: number,
  windowMs: number,
): number[] {
  if (!storage) return []

  let raw: string | null
  try {
    raw = storage.getItem(AI_RATE_LIMIT_KEY)
  } catch {
    return []
  }

  if (!raw) return []

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const cutoff = now - windowMs
    return parsed
      .filter(
        (item): item is number =>
          typeof item === 'number' &&
          Number.isFinite(item) &&
          item > cutoff &&
          item <= now + 60_000,
      )
      .sort((a, b) => a - b)
  } catch {
    return []
  }
}

function writeTimestamps(storage: Storage | null, timestamps: number[]): void {
  if (!storage) return
  try {
    if (timestamps.length === 0) {
      storage.removeItem(AI_RATE_LIMIT_KEY)
    } else {
      storage.setItem(AI_RATE_LIMIT_KEY, JSON.stringify(timestamps))
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(AI_RATE_LIMIT_EVENT))
    }
  } catch {
    // Abaikan kegagalan storage kuota supaya tidak memblokir fitur non-AI
  }
}

function buildStatus(
  timestamps: number[],
  now: number,
  limit: number,
  windowMs: number,
): RateLimitStatus {
  const used = timestamps.length
  const remaining = Math.max(0, limit - used)
  const allowed = used < limit
  const oldest = timestamps.at(0)
  const resetInMs =
    oldest === undefined ? 0 : Math.max(0, oldest + windowMs - now)
  const resetInMinutes =
    resetInMs === 0 ? 0 : Math.max(1, Math.ceil(resetInMs / 60_000))

  return {
    used,
    remaining,
    limit,
    allowed,
    resetInMinutes,
    message: allowed
      ? null
      : `Batas aman penggunaan AI tercapai (${limit} permintaan per jam) agar kunci API kamu tidak cepat habis. Coba lagi sekitar ${resetInMinutes} menit lagi.`,
  }
}

export function getRateLimitStatus(
  options: RateLimitOptions = {},
): RateLimitStatus {
  const storage =
    options.storage === undefined ? getBrowserStorage() : options.storage
  const now = options.now ?? Date.now()
  const limit = options.limit ?? MAX_AI_CALLS_PER_HOUR
  const windowMs = options.windowMs ?? RATE_LIMIT_WINDOW_MS

  const timestamps = readTimestamps(storage, now, windowMs)
  return buildStatus(timestamps, now, limit, windowMs)
}

export function checkRateLimit(
  options: RateLimitOptions = {},
): RateLimitStatus {
  return getRateLimitStatus(options)
}

export function consumeRateLimit(
  options: RateLimitOptions = {},
): RateLimitStatus {
  const storage =
    options.storage === undefined ? getBrowserStorage() : options.storage
  const now = options.now ?? Date.now()
  const limit = options.limit ?? MAX_AI_CALLS_PER_HOUR
  const windowMs = options.windowMs ?? RATE_LIMIT_WINDOW_MS

  const timestamps = readTimestamps(storage, now, windowMs)
  const currentStatus = buildStatus(timestamps, now, limit, windowMs)
  if (!currentStatus.allowed) {
    return currentStatus
  }

  const next = [...timestamps, now]
  writeTimestamps(storage, next)
  const afterStatus = buildStatus(next, now, limit, windowMs)
  return {
    ...afterStatus,
    allowed: true,
    message: null,
  }
}

export function resetRateLimit(storage?: Storage | null): void {
  const targetStorage = storage === undefined ? getBrowserStorage() : storage
  writeTimestamps(targetStorage, [])
}

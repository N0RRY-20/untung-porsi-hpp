import { aiByok } from './config'
import { AiClientError, translateAiError } from './errors'
import { consumeRateLimit } from './rate-limit'
import type { ActionRequest } from './schemas'
import type { AiErrorPayload } from './types'

const DEFAULT_TIMEOUT_MS = 60_000

type CallAiOptions = {
  apiKeyOverride?: string
  timeoutMs?: number
  skipRateLimit?: boolean
}

function parseErrorBody(raw: unknown): AiErrorPayload | null {
  if (typeof raw !== 'object' || raw === null || !('error' in raw)) {
    return null
  }
  const errorValue = raw.error
  if (typeof errorValue !== 'object' || errorValue === null) {
    return null
  }
  const record = errorValue as Record<string, unknown>
  const code =
    typeof record.code === 'string'
      ? record.code
      : typeof record.type === 'string'
        ? record.type
        : 'UNKNOWN'
  const message = typeof record.message === 'string' ? record.message : ''
  return { error: { code, message } }
}

export async function callAiAction<TResponse>(
  payload: ActionRequest,
  options: CallAiOptions = {},
): Promise<TResponse> {
  if (!options.skipRateLimit) {
    const rate = consumeRateLimit()
    if (!rate.allowed) {
      throw new AiClientError(
        'RATE_LIMITED_LOCAL',
        429,
        rate.message ?? translateAiError('RATE_LIMITED_LOCAL', 429),
      )
    }
  }

  let apiKey = options.apiKeyOverride?.trim() ?? ''
  if (!apiKey) {
    await aiByok.ready()
    const headers = aiByok.headers('gemini')
    apiKey = headers['x-byok-gemini'] ?? ''
  }

  if (!apiKey) {
    throw new AiClientError(
      'BYOK_MISSING',
      401,
      translateAiError('BYOK_MISSING', 401),
    )
  }

  const controller = new AbortController()
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch('/api/ai/action', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-byok-gemini': apiKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    let parsedBody: unknown = null
    try {
      parsedBody = await response.json()
    } catch {
      parsedBody = null
    }

    if (!response.ok) {
      const errorPayload = parseErrorBody(parsedBody)
      const code = errorPayload?.error.code ?? 'HTTP_ERROR'
      const rawMessage = errorPayload?.error.message ?? null
      throw new AiClientError(
        code,
        response.status,
        translateAiError(code, response.status, rawMessage),
      )
    }

    if (
      typeof parsedBody === 'object' &&
      parsedBody !== null &&
      'data' in parsedBody
    ) {
      return (parsedBody as { data: TResponse }).data
    }

    throw new AiClientError(
      'INVALID_RESPONSE',
      500,
      translateAiError('INVALID_RESPONSE', 500),
    )
  } catch (error) {
    if (error instanceof AiClientError) {
      throw error
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new AiClientError('TIMEOUT', 408, translateAiError('TIMEOUT', 408))
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AiClientError('TIMEOUT', 408, translateAiError('TIMEOUT', 408))
    }
    throw new AiClientError(
      'NETWORK_ERROR',
      0,
      translateAiError('NETWORK_ERROR', 0),
    )
  } finally {
    clearTimeout(timeoutId)
  }
}

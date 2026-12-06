import { scrubSecrets } from '@tanstack/ai/byok'
import { getByokKey } from '@tanstack/ai/byok/server'
import type { AiErrorPayload } from '../types'

export const MAX_AI_BODY_BYTES = 5 * 1024 * 1024

export function errorJsonResponse(
  status: number,
  code: string,
  message: string,
): Response {
  const payload: AiErrorPayload = {
    error: { code, message },
  }
  return Response.json(payload, { status })
}

export async function readLimitedJsonBody(
  request: Request,
  maxBytes = MAX_AI_BODY_BYTES,
): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  const contentLengthHeader = request.headers.get('content-length')
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader)
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return {
        ok: false,
        response: errorJsonResponse(
          413,
          'PAYLOAD_TOO_LARGE',
          'Ukuran permintaan melebihi batas maksimal 5MB.',
        ),
      }
    }
  }

  let rawText: string
  try {
    rawText = await request.text()
  } catch {
    return {
      ok: false,
      response: errorJsonResponse(
        400,
        'INVALID_BODY',
        'Gagal membaca isi permintaan.',
      ),
    }
  }

  const byteSize = new TextEncoder().encode(rawText).byteLength
  if (byteSize > maxBytes) {
    return {
      ok: false,
      response: errorJsonResponse(
        413,
        'PAYLOAD_TOO_LARGE',
        'Ukuran permintaan melebihi batas maksimal 5MB.',
      ),
    }
  }

  try {
    const body: unknown = JSON.parse(rawText)
    return { ok: true, body }
  } catch {
    return {
      ok: false,
      response: errorJsonResponse(
        400,
        'INVALID_JSON',
        'Format JSON pada permintaan tidak valid.',
      ),
    }
  }
}

/**
 * WAJIB memakai slug literal `'gemini'` agar pembacaan kunci murni header-only
 * (`x-byok-gemini`) dan tidak pernah fallback ke env server.
 */
export function extractGeminiKeyHeaderOnly(request: Request): string | null {
  return getByokKey(request, 'gemini')
}

function extractNumericStatus(error: unknown): number | null {
  if (typeof error !== 'object' || error === null) return null
  if ('status' in error && typeof error.status === 'number') {
    return error.status
  }
  if ('statusCode' in error && typeof error.statusCode === 'number') {
    return error.statusCode
  }
  if ('cause' in error) {
    return extractNumericStatus(error.cause)
  }
  return null
}

function extractErrorText(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  if (typeof error === 'string') return error
  return 'Terjadi kesalahan saat memanggil model AI.'
}

export function classifyProviderError(
  error: unknown,
  secretsToScrub: ReadonlyArray<string> = [],
): { status: number; code: string; message: string } {
  const statusHint = extractNumericStatus(error)
  const rawMessage = scrubSecrets(extractErrorText(error), secretsToScrub)
  const lower = rawMessage.toLowerCase()

  if (
    (error instanceof Error && error.name === 'AbortError') ||
    lower.includes('aborted') ||
    lower.includes('timeout')
  ) {
    return {
      status: 408,
      code: 'TIMEOUT',
      message: 'Permintaan ke Gemini melebihi batas waktu.',
    }
  }

  if (
    statusHint === 401 ||
    statusHint === 403 ||
    lower.includes('api key not valid') ||
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key') ||
    lower.includes('unauthorized') ||
    lower.includes('permission_denied')
  ) {
    return {
      status: 401,
      code: 'INVALID_API_KEY',
      message: 'Kunci API Gemini ditolak.',
    }
  }

  if (
    statusHint === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests')
  ) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      message: 'Kuota Gemini habis atau batas permintaan tercapai.',
    }
  }

  if (
    statusHint === 404 ||
    (lower.includes('model') && lower.includes('not found'))
  ) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: 'Model Gemini tidak ditemukan atau belum didukung.',
    }
  }

  if (statusHint === 400) {
    return {
      status: 400,
      code: 'PROVIDER_BAD_REQUEST',
      message: 'Permintaan tidak dapat diproses oleh Gemini.',
    }
  }

  return {
    status:
      statusHint && statusHint >= 400 && statusHint < 600 ? statusHint : 502,
    code: 'UPSTREAM_ERROR',
    message: 'Gagal terhubung ke layanan Gemini.',
  }
}

export function logAiAccess(
  route: string,
  status: number,
  startedAtMs: number,
): void {
  if (process.env.VITEST) return
  const durationMs = Math.max(0, Math.round(Date.now() - startedAtMs))
  console.info(`[ai] route=${route} status=${status} durationMs=${durationMs}`)
}

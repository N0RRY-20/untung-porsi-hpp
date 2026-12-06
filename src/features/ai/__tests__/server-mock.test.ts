import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { handleAiActionRequest } from '#/features/ai/server/action-handler'
import { handleAiChatRequest } from '#/features/ai/server/chat-handler'
import { MAX_AI_BODY_BYTES } from '#/features/ai/server/http'

const originalMockEnv = process.env.AI_MOCK
const originalGoogleEnv = process.env.GOOGLE_API_KEY
const originalGeminiEnv = process.env.GEMINI_API_KEY

beforeEach(() => {
  process.env.AI_MOCK = '1'
})

afterEach(() => {
  if (originalMockEnv === undefined) {
    delete process.env.AI_MOCK
  } else {
    process.env.AI_MOCK = originalMockEnv
  }
  if (originalGoogleEnv === undefined) {
    delete process.env.GOOGLE_API_KEY
  } else {
    process.env.GOOGLE_API_KEY = originalGoogleEnv
  }
  if (originalGeminiEnv === undefined) {
    delete process.env.GEMINI_API_KEY
  } else {
    process.env.GEMINI_API_KEY = originalGeminiEnv
  }
})

describe('/api/ai/action (mock upstream AI_MOCK=1)', () => {
  it('menolak request tanpa header x-byok-gemini dan tidak pernah fallback ke env server', async () => {
    process.env.GOOGLE_API_KEY = 'server-secret-should-not-be-used'
    process.env.GEMINI_API_KEY = 'server-secret-should-not-be-used'

    const response = await handleAiActionRequest(
      new Request('http://localhost/api/ai/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ping' }),
      }),
    )

    expect(response.status).toBe(401)
    const body = (await response.json()) as { error: { code: string } }
    expect(body.error.code).toBe('BYOK_MISSING')
  })

  it('menolak payload lebih dari 5MB dengan status 413', async () => {
    const oversizeString = 'a'.repeat(MAX_AI_BODY_BYTES + 100)
    const response = await handleAiActionRequest(
      new Request('http://localhost/api/ai/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-byok-gemini': 'valid-test-key',
        },
        body: JSON.stringify({
          action: 'scan-struk',
          imageBase64: oversizeString,
          mimeType: 'image/jpeg',
        }),
      }),
    )

    expect(response.status).toBe(413)
  })

  it('meneruskan status 401 dan 429 simulasi provider error', async () => {
    const res401 = await handleAiActionRequest(
      new Request('http://localhost/api/ai/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-byok-gemini': 'MOCK_INVALID_KEY',
        },
        body: JSON.stringify({ action: 'ping' }),
      }),
    )
    expect(res401.status).toBe(401)

    const res429 = await handleAiActionRequest(
      new Request('http://localhost/api/ai/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-byok-gemini': 'MOCK_QUOTA_KEY',
        },
        body: JSON.stringify({ action: 'ping' }),
      }),
    )
    expect(res429.status).toBe(429)
  })

  it('mengembalikan respons valid untuk ping, scan-struk, sulap-resep, dan konsultan', async () => {
    const headers = {
      'Content-Type': 'application/json',
      'x-byok-gemini': 'valid-mock-key',
    }

    const pingRes = await handleAiActionRequest(
      new Request('http://localhost/api/ai/action', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'ping' }),
      }),
    )
    expect(pingRes.status).toBe(200)
    const pingJson = (await pingRes.json()) as { data: { ok: boolean } }
    expect(pingJson.data.ok).toBe(true)

    const scanRes = await handleAiActionRequest(
      new Request('http://localhost/api/ai/action', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'scan-struk',
          imageBase64: 'ZmFrZS1pbWFnZQ==',
          mimeType: 'image/jpeg',
        }),
      }),
    )
    expect(scanRes.status).toBe(200)
    const scanJson = (await scanRes.json()) as {
      data: { items: Array<{ nama: string }> }
    }
    expect(scanJson.data.items.length).toBeGreaterThanOrEqual(5)

    const sulapRes = await handleAiActionRequest(
      new Request('http://localhost/api/ai/action', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'sulap-resep',
          namaResep: 'Croissant Mentega',
          jumlahPorsi: 10,
        }),
      }),
    )
    expect(sulapRes.status).toBe(200)
    const sulapJson = (await sulapRes.json()) as {
      data: { bahan: unknown[]; biayaLain: Array<{ nama: string }> }
    }
    expect(sulapJson.data.bahan.length).toBeGreaterThanOrEqual(6)
    expect(sulapJson.data.biayaLain.length).toBeGreaterThanOrEqual(3)

    const konsultanRes = await handleAiActionRequest(
      new Request('http://localhost/api/ai/action', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'konsultan',
          breakdown: {
            namaResep: 'Croissant Mentega',
            jumlahPorsi: 10,
            hpp: 19660,
            totalBahan: 96100,
            totalBiayaLainPerPorsi: 10050,
            hargaJual: 22000,
            untung: 2340,
            margin: 10.6,
            targetMargin: 30,
            saranHarga: 28100,
            statusLabel: 'Margin tipis',
            bahanTerurutDesc: [
              {
                nama: 'Butter premium',
                biayaTotal: 60000,
                biayaPerPorsi: 6000,
              },
            ],
            biayaLain: [{ nama: 'Tenaga kerja', nominalPerPorsi: 8000 }],
          },
        }),
      }),
    )
    expect(konsultanRes.status).toBe(200)
    const konsultanJson = (await konsultanRes.json()) as {
      data: { diagnosis: string; saran: string[] }
    }
    expect(konsultanJson.data.diagnosis).toContain('Tenaga kerja')
    expect(konsultanJson.data.saran.length).toBeLessThanOrEqual(3)
  })
})

describe('/api/ai/chat (mock upstream AI_MOCK=1)', () => {
  it('menolak request tanpa key dan mengirim SSE valid saat key tersedia', async () => {
    const missingRes = await handleAiChatRequest(
      new Request('http://localhost/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threadId: 't1',
          runId: 'r1',
          messages: [{ id: 'm1', role: 'user', content: 'Halo' }],
          tools: [],
          context: [],
        }),
      }),
    )
    expect(missingRes.status).toBe(401)

    const okRes = await handleAiChatRequest(
      new Request('http://localhost/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-byok-gemini': 'valid-mock-key',
        },
        body: JSON.stringify({
          threadId: 't1',
          runId: 'r1',
          messages: [{ id: 'm1', role: 'user', content: 'Halo' }],
          tools: [],
          context: [],
        }),
      }),
    )
    expect(okRes.status).toBe(200)
    expect(okRes.headers.get('content-type')).toContain('text/event-stream')
    const sseText = await okRes.text()
    expect(sseText).toContain('RUN_STARTED')
    expect(sseText).toContain('TEXT_MESSAGE_CONTENT')
    expect(sseText).toContain('RUN_FINISHED')
  })
})

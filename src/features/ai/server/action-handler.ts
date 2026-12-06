import { chat } from '@tanstack/ai'
import type { ContentPart } from '@tanstack/ai'
import { createGeminiChat } from '@tanstack/ai-gemini'
import { formatMargin, formatRupiah } from '#/features/kalkulator/format'
import { resolveGeminiModel } from '../models'
import {
  ActionRequestSchema,
  KonsultanOutputSchema,
  PingOutputSchema,
  ScanStrukOutputSchema,
  SulapResepOutputSchema,
} from '../schemas'
import type { ActionRequest } from '../schemas'
import {
  classifyProviderError,
  errorJsonResponse,
  extractGeminiKeyHeaderOnly,
  logAiAccess,
  readLimitedJsonBody,
} from './http'
import {
  buildMockActionResponse,
  checkMockAuthError,
  isAiMockEnabled,
} from './mock'
import {
  KONSULTAN_SYSTEM_PROMPT,
  PING_SYSTEM_PROMPT,
  SCAN_STRUK_SYSTEM_PROMPT,
  SULAP_RESEP_SYSTEM_PROMPT,
} from './prompts'

const UPSTREAM_TIMEOUT_MS = 60_000

function formatKonsultanPrompt(
  breakdown: Extract<ActionRequest, { action: 'konsultan' }>['breakdown'],
): string {
  const bahanLines = breakdown.bahanTerurutDesc
    .map(
      (item, index) =>
        `${index + 1}. ${item.nama}: total batch ${formatRupiah(item.biayaTotal)}, per porsi ${formatRupiah(item.biayaPerPorsi)}`,
    )
    .join('\n')

  const biayaLainLines =
    breakdown.biayaLain.length > 0
      ? breakdown.biayaLain
          .map(
            (item) =>
              `- ${item.nama}: ${formatRupiah(item.nominalPerPorsi)}/porsi`,
          )
          .join('\n')
      : '- Tidak ada biaya lain'

  return [
    `Resep: ${breakdown.namaResep} (${breakdown.jumlahPorsi} porsi)`,
    `Total biaya bahan seluruh batch: ${formatRupiah(breakdown.totalBahan)}`,
    `Total biaya lain per porsi: ${formatRupiah(breakdown.totalBiayaLainPerPorsi)}`,
    `Modal per porsi (HPP): ${formatRupiah(breakdown.hpp)}`,
    `Harga jual per porsi: ${breakdown.hargaJual !== null ? formatRupiah(breakdown.hargaJual) : 'Belum diisi'}`,
    `Untung per porsi: ${breakdown.untung !== null ? formatRupiah(breakdown.untung) : 'Belum tersedia'}`,
    `Margin: ${breakdown.margin !== null ? formatMargin(breakdown.margin) : 'Belum tersedia'}`,
    `Status margin: ${breakdown.statusLabel ?? 'Belum dinilai'}`,
    `Target margin: ${breakdown.targetMargin !== null ? `${breakdown.targetMargin}%` : 'Belum diisi'}`,
    `Saran harga jual (pembulatan lokal): ${breakdown.saranHarga !== null ? formatRupiah(breakdown.saranHarga) : 'Belum tersedia'}`,
    '',
    'Kontributor biaya bahan (diurutkan dari terbesar ke terkecil):',
    bahanLines || '- Belum ada data bahan',
    '',
    'Rincian biaya lain per porsi:',
    biayaLainLines,
  ].join('\n')
}

export async function handleAiActionRequest(
  request: Request,
): Promise<Response> {
  const startedAt = Date.now()
  let status = 200
  let apiKeyForScrub = ''

  try {
    const apiKey = extractGeminiKeyHeaderOnly(request)
    if (!apiKey) {
      status = 401
      return errorJsonResponse(
        401,
        'BYOK_MISSING',
        'Kunci API Gemini belum dikirim.',
      )
    }
    apiKeyForScrub = apiKey

    const bodyResult = await readLimitedJsonBody(request)
    if (!bodyResult.ok) {
      status = bodyResult.response.status
      return bodyResult.response
    }

    const parsed = ActionRequestSchema.safeParse(bodyResult.body)
    if (!parsed.success) {
      status = 400
      return errorJsonResponse(
        400,
        'INVALID_REQUEST',
        'Parameter permintaan AI tidak lengkap atau tidak valid.',
      )
    }

    const actionRequest = parsed.data

    if (isAiMockEnabled()) {
      const mockAuthErr = checkMockAuthError(apiKey)
      if (mockAuthErr) {
        status = mockAuthErr.status
        return errorJsonResponse(
          mockAuthErr.status,
          mockAuthErr.code,
          mockAuthErr.message,
        )
      }
      return Response.json({ data: buildMockActionResponse(actionRequest) })
    }

    const model = resolveGeminiModel(actionRequest.model)
    const adapter = createGeminiChat(model, apiKey, {
      httpOptions: { timeout: UPSTREAM_TIMEOUT_MS },
    })

    const abortController = new AbortController()
    const timeoutId = setTimeout(
      () => abortController.abort(),
      UPSTREAM_TIMEOUT_MS,
    )

    try {
      const threadId = globalThis.crypto.randomUUID()

      switch (actionRequest.action) {
        case 'ping': {
          const data = await chat({
            adapter,
            threadId,
            systemPrompts: [PING_SYSTEM_PROMPT],
            messages: [
              { role: 'user', content: 'Ping koneksi. Balas ok: true.' },
            ],
            outputSchema: PingOutputSchema,
            abortController,
            modelOptions: { temperature: 0, maxOutputTokens: 64 },
          })
          return Response.json({ data })
        }

        case 'scan-struk': {
          const content: Array<ContentPart> = [
            {
              type: 'text',
              content:
                'Baca foto struk belanja ini dan ekstrak setiap item bahan sesuai format JSON.',
            },
            {
              type: 'image',
              source: {
                type: 'data',
                value: actionRequest.imageBase64,
                mimeType: actionRequest.mimeType,
              },
            },
          ]
          const data = await chat({
            adapter,
            threadId,
            systemPrompts: [SCAN_STRUK_SYSTEM_PROMPT],
            messages: [{ role: 'user', content }],
            outputSchema: ScanStrukOutputSchema,
            abortController,
            modelOptions: { temperature: 0.1 },
          })
          return Response.json({ data })
        }

        case 'sulap-resep': {
          const data = await chat({
            adapter,
            threadId,
            systemPrompts: [SULAP_RESEP_SYSTEM_PROMPT],
            messages: [
              {
                role: 'user',
                content: `Buatkan draft resep "${actionRequest.namaResep}" untuk ${actionRequest.jumlahPorsi} porsi beserta daftar bahan, perkiraan harga beli di Indonesia, dan biaya lain per porsi (wajib ada tenaga kerja, gas/listrik, dan kemasan).`,
              },
            ],
            outputSchema: SulapResepOutputSchema,
            abortController,
            modelOptions: { temperature: 0.3 },
          })
          return Response.json({ data })
        }

        case 'konsultan': {
          const data = await chat({
            adapter,
            threadId,
            systemPrompts: [KONSULTAN_SYSTEM_PROMPT],
            messages: [
              {
                role: 'user',
                content: formatKonsultanPrompt(actionRequest.breakdown),
              },
            ],
            outputSchema: KonsultanOutputSchema,
            abortController,
            modelOptions: { temperature: 0.3 },
          })
          return Response.json({ data })
        }
      }
    } finally {
      clearTimeout(timeoutId)
    }
  } catch (error) {
    const classified = classifyProviderError(
      error,
      apiKeyForScrub ? [apiKeyForScrub] : [],
    )
    status = classified.status
    return errorJsonResponse(
      classified.status,
      classified.code,
      classified.message,
    )
  } finally {
    logAiAccess('/api/ai/action', status, startedAt)
  }
}

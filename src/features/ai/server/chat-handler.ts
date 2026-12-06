import {
  chat,
  chatParamsFromRequestBody,
  maxIterations,
  toServerSentEventsResponse,
} from '@tanstack/ai'
import { byokMissing } from '@tanstack/ai/byok/server'
import { createGeminiChat } from '@tanstack/ai-gemini'
import { resolveGeminiModel } from '../models'
import { ASISTEN_TOOL_DEFINITIONS } from '../tools/definitions'
import {
  classifyProviderError,
  errorJsonResponse,
  extractGeminiKeyHeaderOnly,
  logAiAccess,
  readLimitedJsonBody,
} from './http'
import {
  checkMockAuthError,
  createMockChatStream,
  isAiMockEnabled,
} from './mock'
import { ASISTEN_CHAT_SYSTEM_PROMPT } from './prompts'

const UPSTREAM_TIMEOUT_MS = 60_000
const MAX_CHAT_ITERATIONS = 5

export async function handleAiChatRequest(request: Request): Promise<Response> {
  const startedAt = Date.now()
  let status = 200
  let apiKeyForScrub = ''

  try {
    const apiKey = extractGeminiKeyHeaderOnly(request)
    if (!apiKey) {
      status = 401
      return byokMissing('gemini')
    }
    apiKeyForScrub = apiKey

    const bodyResult = await readLimitedJsonBody(request)
    if (!bodyResult.ok) {
      status = bodyResult.response.status
      return bodyResult.response
    }

    let params: Awaited<ReturnType<typeof chatParamsFromRequestBody>>
    try {
      params = await chatParamsFromRequestBody(bodyResult.body)
    } catch {
      status = 400
      return errorJsonResponse(
        400,
        'INVALID_REQUEST',
        'Format permintaan chat tidak valid.',
      )
    }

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
      const abortController = new AbortController()
      return toServerSentEventsResponse(
        createMockChatStream({
          threadId: params.threadId,
          runId: params.runId,
        }),
        { abortController },
      )
    }

    const model = resolveGeminiModel(params.forwardedProps.model)
    const adapter = createGeminiChat(model, apiKey, {
      httpOptions: { timeout: UPSTREAM_TIMEOUT_MS },
    })

    const abortController = new AbortController()
    const timeoutId = setTimeout(
      () => abortController.abort(),
      UPSTREAM_TIMEOUT_MS,
    )
    const clearTimer = () => clearTimeout(timeoutId)

    const stream = chat({
      adapter,
      messages: params.messages,
      threadId: params.threadId,
      runId: params.runId,
      ...(params.parentRunId ? { parentRunId: params.parentRunId } : {}),
      ...(params.resume ? { resume: params.resume } : {}),
      systemPrompts: [ASISTEN_CHAT_SYSTEM_PROMPT],
      tools: ASISTEN_TOOL_DEFINITIONS,
      agentLoopStrategy: maxIterations(MAX_CHAT_ITERATIONS),
      abortController,
      modelOptions: { temperature: 0.3 },
      middleware: [
        {
          name: 'ai-chat-lifecycle',
          onFinish: clearTimer,
          onAbort: clearTimer,
          onError: clearTimer,
        },
      ],
    })

    return toServerSentEventsResponse(stream, { abortController })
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
    logAiAccess('/api/ai/chat', status, startedAt)
  }
}

import { createFileRoute } from '@tanstack/react-router'
import { handleAiChatRequest } from '#/features/ai/server/chat-handler'

export const Route = createFileRoute('/api/ai/chat')({
  server: {
    handlers: {
      POST: ({ request }) => handleAiChatRequest(request),
    },
  },
})

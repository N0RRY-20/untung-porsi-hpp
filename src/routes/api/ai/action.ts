import { createFileRoute } from '@tanstack/react-router'
import { handleAiActionRequest } from '#/features/ai/server/action-handler'

export const Route = createFileRoute('/api/ai/action')({
  server: {
    handlers: {
      POST: ({ request }) => handleAiActionRequest(request),
    },
  },
})

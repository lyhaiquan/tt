import type { FastifyRequest, FastifyReply } from 'fastify'
import { refreshSchema } from '../schemas/refresh.schema.ts'
import { refresh } from '../services/refresh.service.ts'

export async function refreshHandler(request: FastifyRequest, reply: FastifyReply) {
  const parsed = refreshSchema.safeParse(request.body)
  if (!parsed.success) {
    return reply.status(400).send({
      status: 'error',
      code: 'missing_token',
      message: 'refresh_token is required',
    })
  }

  const result = await refresh(parsed.data.refresh_token)

  if ('error' in result) {
    const statusMap: Record<string, number> = {
      invalid_token: 401,
      service_unavailable: 503,
    }
    return reply.status(statusMap[result.error] ?? 401).send({
      status: 'error',
      code: result.error,
    })
  }

  return reply.send(result)
}

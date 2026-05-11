import type { FastifyRequest, FastifyReply } from 'fastify'
import { loginSchema } from '../schemas/login.schema.ts'
import { login } from '../services/login.service.ts'

export async function loginHandler(request: FastifyRequest, reply: FastifyReply) {
  const parsed = loginSchema.safeParse(request.body)
  if (!parsed.success) {
    return reply.status(400).send({
      status: 'error',
      code: 'missing_credentials',
      message: 'username and password are required',
    })
  }

  const result = await login(parsed.data.username, parsed.data.password)

  if ('error' in result) {
    const statusMap: Record<string, number> = {
      invalid_credentials: 401,
      guest_not_allowed: 403,
      email_not_confirmed: 403,
      service_unavailable: 500,
    }
    return reply.status(statusMap[result.error] ?? 401).send({ status: 'error', code: result.error })
  }

  return reply.send(result)
}

import type { FastifyRequest, FastifyReply } from 'fastify'
import { logoutSchema } from '../schemas/logout.schema.ts'
import { logout } from '../services/logout.service.ts'

export async function logoutHandler(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers['authorization']
  let token = ''

  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7)
  } else {
    const parsed = logoutSchema.safeParse(request.body)
    if (parsed.success && parsed.data.token) {
      token = parsed.data.token
    }
  }

  if (!token) {
    return reply.status(400).send({
      status: 'error',
      code: 'missing_token',
      message: 'token is required',
    })
  }

  const result = await logout(token)

  if ('error' in result) {
    return reply.status(401).send({
      status: 'error',
      code: result.error,
      message: 'Token is invalid or has already been revoked',
    })
  }

  return reply.send(result)
}

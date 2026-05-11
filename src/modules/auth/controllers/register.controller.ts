import type { FastifyRequest, FastifyReply } from 'fastify'
import { registerSchema } from '../schemas/register.schema.ts'
import { register } from '../services/register.service.ts'

export async function registerHandler(request: FastifyRequest, reply: FastifyReply) {
  const parsed = registerSchema.safeParse(request.body)
  if (!parsed.success) {
    return reply.status(400).send({
      status: 'error',
      code: 'missing_fields',
      message: 'Invalid input',
      details: parsed.error.flatten(),
    })
  }

  const result = await register(parsed.data)

  if ('error' in result) {
    const statusMap: Record<string, number> = {
      invalid_username: 400,
      invalid_email: 400,
      weak_password: 400,
      username_taken: 409,
      email_taken: 409,
    }
    return reply.status(statusMap[result.error] ?? 400).send({
      status: 'error',
      code: result.error,
      message: result.message,
    })
  }

  return reply.status(201).send(result)
}

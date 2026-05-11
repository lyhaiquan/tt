import type { FastifyRequest, FastifyReply } from 'fastify'
import { coursesQuerySchema } from '../schemas/courses.schema.ts'
import { getCoursesV1, getCoursesV2 } from '../services/courses.service.ts'

async function handleCourses(
  request: FastifyRequest,
  reply: FastifyReply,
  version: 'v1' | 'v2',
) {
  const parsed = coursesQuerySchema.safeParse(request.query)
  if (!parsed.success) {
    return reply.status(400).send({ status: 'error', code: 'invalid_query' })
  }

  const tokenUserId = Number((request as any).tokenData.userId)
  const requestedUserId = parsed.data.userid ?? tokenUserId

  const result = version === 'v1'
    ? await getCoursesV1(requestedUserId, tokenUserId)
    : await getCoursesV2(requestedUserId, tokenUserId)

  if ('error' in result) {
    return reply.status(result.error === 'forbidden' ? 403 : 500).send({ status: 'error', code: result.error, message: result.message })
  }

  return reply.send(result)
}

export const getCoursesV1Handler = (req: FastifyRequest, reply: FastifyReply) => handleCourses(req, reply, 'v1')
export const getCoursesV2Handler = (req: FastifyRequest, reply: FastifyReply) => handleCourses(req, reply, 'v2')

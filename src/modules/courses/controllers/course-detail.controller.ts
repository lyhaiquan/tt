import type { FastifyRequest, FastifyReply } from 'fastify'
import { courseDetailParamsSchema, courseDetailQuerySchema } from '../schemas/course-detail.schema.ts'
import { getCourseDetailV1, getCourseDetailV2 } from '../services/course-detail.service.ts'

async function handleCourseDetail(
  request: FastifyRequest,
  reply: FastifyReply,
  version: 'v1' | 'v2',
) {
  const parsedParams = courseDetailParamsSchema.safeParse(request.params)
  if (!parsedParams.success) {
    return reply.status(400).send({ status: 'error', code: 'invalid_params' })
  }

  const parsedQuery = courseDetailQuerySchema.safeParse(request.query)
  if (!parsedQuery.success) {
    return reply.status(400).send({ status: 'error', code: 'invalid_query' })
  }

  const tokenUserId = Number((request as any).tokenData.userId)
  const requestedUserId = parsedQuery.data.userid ?? tokenUserId
  const courseId = parsedParams.data.id

  const result = version === 'v1'
    ? await getCourseDetailV1(requestedUserId, tokenUserId, courseId)
    : await getCourseDetailV2(requestedUserId, tokenUserId, courseId)

  if ('error' in result) {
    const status = result.error === 'forbidden' ? 403 : result.error === 'not_found' ? 404 : 500
    return reply.status(status).send({ status: 'error', code: result.error, message: result.message })
  }

  return reply.send(result)
}

export const getCourseDetailV1Handler = (req: FastifyRequest, reply: FastifyReply) => handleCourseDetail(req, reply, 'v1')
export const getCourseDetailV2Handler = (req: FastifyRequest, reply: FastifyReply) => handleCourseDetail(req, reply, 'v2')

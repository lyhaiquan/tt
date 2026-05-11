import type { FastifyInstance } from 'fastify'
import { getCourseDetailV1Handler, getCourseDetailV2Handler } from './controllers/course-detail.controller.ts'

export default async function courseDetailRoutes(fastify: FastifyInstance) {
  const auth = { preHandler: (fastify as any).authenticate }

  // v1: includes visible flags
  fastify.get('/api/v1/courses/:id', auth, getCourseDetailV1Handler)

  // v2: without visible flags
  fastify.get('/api/v2/courses/:id', auth, getCourseDetailV2Handler)
}

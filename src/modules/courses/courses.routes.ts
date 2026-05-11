import type { FastifyInstance } from 'fastify'
import { getCoursesV1Handler, getCoursesV2Handler } from './controllers/courses.controller.ts'

export default async function courseRoutes(fastify: FastifyInstance) {
  const auth = { preHandler: (fastify as any).authenticate }

  // v1: includes visible flags (deprecated)
  fastify.get('/api/v1/courses', auth, getCoursesV1Handler)

  // v2: without visible flags
  fastify.get('/api/v2/courses', auth, getCoursesV2Handler)
}

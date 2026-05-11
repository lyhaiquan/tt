import type { FastifyInstance } from 'fastify'
import { loginHandler } from './controllers/login.controller.ts'
import { logoutHandler } from './controllers/logout.controller.ts'
import { registerHandler } from './controllers/register.controller.ts'
import { refreshHandler } from './controllers/refresh.controller.ts'

export default async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/api/v1/auth/login', loginHandler)
  fastify.post('/api/v1/auth/logout', logoutHandler)
  fastify.post('/api/v1/auth/register', registerHandler)
  fastify.post('/api/v1/auth/refresh', refreshHandler)
}

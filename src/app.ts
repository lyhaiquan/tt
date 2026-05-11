import Fastify from 'fastify'
import corsPlugin from './plugins/cors.ts'
import authPlugin from './plugins/auth.ts'
import authRoutes from './modules/auth/auth.routes.ts'
import courseRoutes from './modules/courses/courses.routes.ts'
import courseDetailRoutes from './modules/courses/course-detail.routes.ts'

const fastify = Fastify({ logger: true })

fastify.register(corsPlugin)
fastify.register(authPlugin)
fastify.register(authRoutes)
fastify.register(courseRoutes)
fastify.register(courseDetailRoutes)

export default fastify

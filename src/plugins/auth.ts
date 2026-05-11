import fp from 'fastify-plugin'
import type { FastifyRequest, FastifyReply } from 'fastify'
import { findAccessToken } from '../modules/auth/auth.repository.ts'

export default fp(async (fastify) => {
  fastify.decorate('authenticate', async function (request: FastifyRequest, reply: FastifyReply) {
    const authHeader = request.headers['authorization']
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined

    if (!token) {
      return reply.status(401).send({ status: 'error', code: 'missing_token', message: 'Authorization header required' })
    }

    // Validate access token (tokentype = 1, có TTL)
    const record = await findAccessToken(token)

    if (!record) {
      return reply.status(401).send({ status: 'error', code: 'invalid_token', message: 'Invalid access token' })
    }

    const now = BigInt(Math.floor(Date.now() / 1000))
    if (record.validuntil && record.validuntil > 0n && record.validuntil < now) {
      return reply.status(401).send({ status: 'error', code: 'token_expired', message: 'Access token has expired. Please use refresh token to get a new one.' })
    }

    ;(request as any).tokenData = { userId: record.userid, tokenId: record.id }
  })
})

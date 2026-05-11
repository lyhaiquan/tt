import 'dotenv/config'

// Allow BigInt values to be serialized as numbers in JSON responses
;(BigInt.prototype as any).toJSON = function () { return Number(this) }

import fastify from './app.ts'

const PORT = Number(process.env.PORT) || 3001
const HOST = process.env.HOST || '0.0.0.0'

fastify.listen({ port: PORT, host: HOST }, (err) => {
  if (err) {
    fastify.log.error(err)
    process.exit(1)
  }
})

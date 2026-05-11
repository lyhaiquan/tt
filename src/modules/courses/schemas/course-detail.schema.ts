import { z } from 'zod'

export const courseDetailParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export const courseDetailQuerySchema = z.object({
  userid: z.coerce.number().int().positive().optional(),
})

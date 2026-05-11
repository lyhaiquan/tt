import { z } from 'zod'

export const coursesQuerySchema = z.object({
  userid: z.coerce.number().int().positive().optional(),
})

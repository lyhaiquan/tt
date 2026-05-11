import { z } from 'zod'

export const registerSchema = z.object({
  username: z.string().min(3).max(100),
  email: z.string().email(),
  password: z.string().min(1),
  firstname: z.string().optional(),
  lastname: z.string().optional(),
})

export type RegisterInput = z.infer<typeof registerSchema>

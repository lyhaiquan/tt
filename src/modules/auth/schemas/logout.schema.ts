import { z } from 'zod'

export const logoutSchema = z.object({
  token: z.string().optional(),
})

export type LogoutInput = z.infer<typeof logoutSchema>

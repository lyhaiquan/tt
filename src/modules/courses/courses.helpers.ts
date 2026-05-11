import { findActiveUserById, getSiteAdminIds } from './courses.repository.ts'

export function emptyResponse(userId: number) {
  return { status: 'success', userid: userId, total: 0, courses: [] }
}

export async function isSiteAdmin(userId: number): Promise<boolean> {
  const adminIds = await getSiteAdminIds()
  return adminIds.includes(String(userId))
}

export async function resolveTargetUserId(requestedId: number, tokenUserId: number): Promise<number | null> {
  if (!requestedId || requestedId === tokenUserId) return tokenUserId

  const admin = await isSiteAdmin(tokenUserId)
  if (!admin) return null

  const target = await findActiveUserById(requestedId)
  return target ? requestedId : null
}

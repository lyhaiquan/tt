import {
  findMoodleToken,
  findExternalService,
  findSystemContext,
  createAccessToken,
  deleteAccessTokensByUser,
} from '../auth.repository.ts'

export async function refresh(refreshToken: string) {
  // Validate refresh token (Moodle token, tokentype=0)
  const moodleToken = await findMoodleToken(refreshToken)
  if (!moodleToken) return { error: 'invalid_token' }

  // Lấy service + context
  const service = await findExternalService('local_authapi')
  if (!service) return { error: 'service_unavailable' }

  const systemCtx = await findSystemContext()
  const contextId = systemCtx?.id ?? BigInt(1)

  // Xóa access token cũ, tạo mới
  await deleteAccessTokensByUser(moodleToken.userid)
  const newAccessToken = await createAccessToken({
    userId: moodleToken.userid,
    serviceId: service.id,
    contextId,
  })

  return {
    status: 'success',
    token_type: 'Bearer',
    access_token: newAccessToken.token,
    access_token_expires_in: 1 * 60,
  }
}

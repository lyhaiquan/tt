import { findMoodleToken, deleteMoodleToken, deleteAccessTokensByUser } from '../auth.repository.ts'

export async function logout(token: string) {
  // token ở đây là refresh_token (Moodle token, tokentype=0)
  const record = await findMoodleToken(token)
  if (!record) return { error: 'invalid_token' }

  // Xóa cả access token lẫn refresh token của user
  await deleteAccessTokensByUser(record.userid)
  await deleteMoodleToken(record.id)

  return { status: 'success', message: 'Logged out successfully' }
}

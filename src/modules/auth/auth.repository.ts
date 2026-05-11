import crypto from 'crypto'
import prisma from '../../utils/prisma.ts'

const EXTERNAL_TOKEN_PERMANENT = 0
export const ACCESS_TOKEN_TYPE = 1    
export const ACCESS_TOKEN_TTL = 1 * 60 // 1 phút tính bằng giây

// ─── User queries ─────────────────────────────────────────────────────────────

export async function findUserByUsername(username: string) {
  return prisma.mdl_user.findFirst({
    where: { username, deleted: false, suspended: false },
  })
}

export async function findUserById(id: number) {
  return prisma.mdl_user.findFirst({
    where: { id: BigInt(id), deleted: false },
  })
}

export async function findUserByEmail(email: string) {
  return prisma.mdl_user.findFirst({
    where: { email, deleted: false },
  })
}

export async function createUser(data: {
  username: string
  password: string
  email: string
  firstname: string
  lastname: string
}) {
  const now = BigInt(Math.floor(Date.now() / 1000))
  return prisma.mdl_user.create({
    data: {
      auth: 'manual',
      confirmed: true,
      username: data.username,
      password: data.password,
      email: data.email,
      firstname: data.firstname,
      lastname: data.lastname,
      timecreated: now,
      timemodified: now,
    },
  })
}

// ─── Config queries ───────────────────────────────────────────────────────────

export async function getConfigValue(name: string): Promise<string | null> {
  const cfg = await prisma.mdl_config.findFirst({ where: { name } })
  return cfg?.value ?? null
}

// ─── Moodle refresh token (mdl_external_tokens, tokentype = 0) ────────────────

export async function findMoodleToken(token: string) {
  return prisma.mdl_external_tokens.findFirst({
    where: { token, tokentype: EXTERNAL_TOKEN_PERMANENT },
  })
}

export async function findMoodleTokenByUser(userId: bigint, serviceId: bigint) {
  return prisma.mdl_external_tokens.findFirst({
    where: {
      userid: userId,
      externalserviceid: serviceId,
      tokentype: EXTERNAL_TOKEN_PERMANENT,
    },
  })
}

export async function updateMoodleTokenLastAccess(tokenId: bigint) {
  const now = BigInt(Math.floor(Date.now() / 1000))
  return prisma.mdl_external_tokens.update({
    where: { id: tokenId },
    data: { lastaccess: now },
  })
}

export async function createMoodleToken(data: {
  userId: bigint
  serviceId: bigint
  contextId: bigint
}) {
  const now = BigInt(Math.floor(Date.now() / 1000))
  const token = crypto.randomBytes(16).toString('hex')
  return prisma.mdl_external_tokens.create({
    data: {
      token,
      tokentype: EXTERNAL_TOKEN_PERMANENT,
      userid: data.userId,
      externalserviceid: data.serviceId,
      contextid: data.contextId,
      creatorid: data.userId,
      timecreated: now,
      lastaccess: now,
      validuntil: BigInt(0),
    },
  })
}

export async function deleteMoodleToken(tokenId: bigint) {
  return prisma.mdl_external_tokens.delete({ where: { id: tokenId } })
}

export async function deleteAccessTokensByUser(userId: bigint) {
  return prisma.mdl_external_tokens.deleteMany({
    where: { userid: userId, tokentype: ACCESS_TOKEN_TYPE },
  })
}

// ─── Access token (mdl_external_tokens, tokentype = 1) ───────────────────────

export async function findAccessToken(token: string) {
  return prisma.mdl_external_tokens.findFirst({
    where: { token, tokentype: ACCESS_TOKEN_TYPE },
  })
}

export async function createAccessToken(data: {
  userId: bigint
  serviceId: bigint
  contextId: bigint
}) {
  const now = BigInt(Math.floor(Date.now() / 1000))
  const token = crypto.randomBytes(32).toString('hex')
  const expiresAt = now + BigInt(ACCESS_TOKEN_TTL)

  return prisma.mdl_external_tokens.create({
    data: {
      token,
      tokentype: ACCESS_TOKEN_TYPE,
      userid: data.userId,
      externalserviceid: data.serviceId,
      contextid: data.contextId,
      creatorid: data.userId,
      timecreated: now,
      lastaccess: now,
      validuntil: expiresAt,
    },
  })
}

// ─── External service & context ───────────────────────────────────────────────

export async function findExternalService(shortname: string) {
  return prisma.mdl_external_services.findFirst({
    where: { shortname, enabled: true },
  })
}

export async function findSystemContext() {
  return prisma.mdl_context.findFirst({ where: { contextlevel: 10 } })
}

// ─── Site admins ──────────────────────────────────────────────────────────────

export async function getSiteAdminIds(): Promise<string[]> {
  const cfg = await getConfigValue('siteadmins')
  if (!cfg) return []
  return cfg.split(',').map(s => s.trim())
}

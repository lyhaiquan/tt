import crypto from "crypto";
import bcrypt from "bcryptjs";
// @ts-ignore
import { sha512crypt } from "sha512crypt-node";
import {
  findUserByUsername,
  findExternalService,
  findMoodleTokenByUser,
  updateMoodleTokenLastAccess,
  findSystemContext,
  createMoodleToken,
  createAccessToken,
  deleteAccessTokensByUser,
} from "../auth.repository.ts";

// ─── Password verification ────────────────────────────────────────────────────

function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (
    hash.startsWith("$2y$") ||
    hash.startsWith("$2b$") ||
    hash.startsWith("$2a$")
  ) {
    const normalized = hash.replace(/^\$2y\$/, "$2b$");
    return bcrypt.compare(password, normalized);
  }
  if (hash.startsWith("$6$")) {
    const parts = hash.split("$");
    const saltField = parts.slice(1, -1).join("$");
    const computed = sha512crypt(password, "$" + saltField);
    return Promise.resolve(computed === hash);
  }
  return bcrypt.compare(password, hash);
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function login(username: string, password: string) {
  const lower = username.toLowerCase().trim();

  // 1. Tìm user trong DB
  const user = await findUserByUsername(lower);
  if (!user) return { error: "invalid_credentials" };
  if (user.username === "guest") return { error: "guest_not_allowed" };
  if (!user.confirmed) return { error: "email_not_confirmed" };

  // 2. Xác thực password
  const valid = await verifyPassword(password, user.password);
  if (!valid) return { error: "invalid_credentials" };

  // 3. Lấy service + context
  const service = await findExternalService("local_authapi");
  if (!service) return { error: "service_unavailable" };

  const systemCtx = await findSystemContext();
  const contextId = systemCtx?.id ?? BigInt(1);
  const tokenMeta = { userId: user.id, serviceId: service.id, contextId };

  // 4. Refresh token = Moodle token (tokentype=0, permanent)
  let refreshTokenRecord = await findMoodleTokenByUser(user.id, service.id);
  if (refreshTokenRecord) {
    await updateMoodleTokenLastAccess(refreshTokenRecord.id);
  } else {
    refreshTokenRecord = await createMoodleToken(tokenMeta);
  }
  // 5. Access token mới mỗi lần login (tokentype=1, TTL 15 phút)
  //    Xóa token cũ trước để tránh tích lũy
  await deleteAccessTokensByUser(user.id);
  const accessTokenRecord = await createAccessToken(tokenMeta);

  return {
    status: "success",
    token_type: "Bearer",
    access_token: accessTokenRecord.token,
    access_token_expires_in: 1 * 60, // giây
    refresh_token: refreshTokenRecord.token,
    user: {
      id: Number(user.id),
      username: user.username,
      fullname: `${user.firstname} ${user.lastname}`.trim(),
      email: user.email,
    },
  };
}

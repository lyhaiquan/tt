import bcrypt from 'bcryptjs'
import {
  findUserByUsername,
  findUserByEmail,
  createUser,
  getConfigValue,
} from '../auth.repository.ts'
import type { RegisterInput } from '../schemas/register.schema.ts'

const USERNAME_RE = /^[a-z0-9._@-]+$/

function checkPasswordPolicy(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters'
  if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter'
  if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter'
  if (!/[0-9]/.test(password)) return 'Password must contain a digit'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must contain a non-alphanumeric character'
  return null
}

export async function register(data: RegisterInput) {
  const username = data.username.toLowerCase().trim()

  if (!USERNAME_RE.test(username)) {
    return { error: 'invalid_username', message: 'Username may only contain letters, numbers, and . - _ @' }
  }
  if (username.length < 3 || username.length > 100) {
    return { error: 'invalid_username', message: 'Username must be between 3 and 100 characters' }
  }
  if (['guest', 'admin'].includes(username)) {
    return { error: 'invalid_username', message: 'That username is reserved' }
  }

  const policyError = checkPasswordPolicy(data.password)
  if (policyError) return { error: 'weak_password', message: policyError }

  const existingUsername = await findUserByUsername(username)
  if (existingUsername) return { error: 'username_taken', message: 'Username is already taken' }

  const existingEmail = await findUserByEmail(data.email)
  if (existingEmail) return { error: 'email_taken', message: 'Email is already registered' }

  const passwordHash = await bcrypt.hash(data.password, 10)
  const firstname = data.firstname?.trim() || username
  const lastname = data.lastname?.trim() || username

  const newUser = await createUser({
    username,
    password: passwordHash,
    email: data.email,
    firstname,
    lastname,
  })

  return {
    status: 'success',
    message: 'Account created successfully',
    user: {
      id: Number(newUser.id),
      username: newUser.username,
      fullname: `${newUser.firstname} ${newUser.lastname}`.trim(),
      email: newUser.email,
    },
  }
}

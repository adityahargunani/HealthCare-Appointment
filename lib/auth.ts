import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from './prisma'

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-dev-secret-key-replace-in-prod-9988'

export interface TokenPayload {
  userId: string
  email: string
  name: string
  role: 'PATIENT' | 'DOCTOR' | 'ADMIN'
  doctorId?: string
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' })
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload
  } catch (err) {
    return null
  }
}

export async function hashPassword(plain: string): Promise<string> {
  return await bcrypt.hash(plain, 10)
}

export async function comparePassword(plain: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(plain, hash)
}

export async function getAuthenticatedUser(req: NextRequest): Promise<TokenPayload | null> {
  // Check Authorization header
  const authHeader = req.headers.get('authorization')
  let token = ''

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7)
  } else {
    // Check cookies
    const cookie = req.cookies.get('auth_token')
    if (cookie) {
      token = cookie.value
    }
  }

  if (!token) return null
  return verifyToken(token)
}

export async function getUserWithProfile(userId: string) {
  return await prisma.user.findUnique({
    where: { id: userId },
    include: {
      doctorProfile: true,
    },
  })
}

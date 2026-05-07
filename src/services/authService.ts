import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { User, hashPassword, IUser } from '../models/User';

export interface JwtPayload {
  sub: string;
}

export function signToken(userId: string): string {
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] };
  return jwt.sign({ sub: userId }, env.JWT_SECRET, options);
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function registerUser(email: string, password: string, name: string) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new AuthError('Email already registered', 409);

  const passwordHash = await hashPassword(password);
  const user = await User.create({ email, passwordHash, name });
  const token = signToken(user.id);
  return { user, token };
}

export async function loginUser(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase(), deletedAt: null });
  if (!user) throw new AuthError('Invalid credentials', 401);

  const ok = await user.comparePassword(password);
  if (!ok) throw new AuthError('Invalid credentials', 401);

  const token = signToken(user.id);
  return { user, token };
}

export function publicUser(user: IUser) {
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

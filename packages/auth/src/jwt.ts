import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import { getConfig, UnauthorizedError } from '@nexus/common';
import type { JwtPayload } from '@nexus/common';

export function signAccessToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
  const config = getConfig();
  return jwt.sign(payload, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN as unknown as SignOptions['expiresIn'],
    issuer: 'nexus',
  });
}

export function signRefreshToken(userId: string): string {
  const config = getConfig();
  return jwt.sign({ sub: userId, type: 'refresh' }, config.JWT_SECRET, {
    expiresIn: config.JWT_REFRESH_EXPIRES_IN as unknown as SignOptions['expiresIn'],
    issuer: 'nexus',
  });
}

export function verifyToken(token: string): JwtPayload {
  const config = getConfig();
  try {
    return jwt.verify(token, config.JWT_SECRET, { issuer: 'nexus' }) as JwtPayload;
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Token expired');
    }
    if (err instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('Invalid token');
    }
    throw new UnauthorizedError('Token verification failed');
  }
}

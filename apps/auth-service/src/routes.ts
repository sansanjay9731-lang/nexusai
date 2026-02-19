import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDb, users, userRoles, roles } from '@nexus/db';
import { signAccessToken, signRefreshToken, hashPassword, comparePassword, verifyToken } from '@nexus/auth';
import {
  generateId,
  sendSuccess,
  ValidationError,
  UnauthorizedError,
  ConflictError,
  NotFoundError,
  ROLES,
} from '@nexus/common';
import type { JwtPayload, Role } from '@nexus/common';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1).max(255),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export async function authRoutes(fastify: FastifyInstance): Promise<void> {
  const db = getDb();

  fastify.post('/register', async (request, reply) => {
    const body = registerSchema.parse(request.body);

    // Check if user exists
    const existing = await db.query.users.findFirst({
      where: eq(users.email, body.email),
    });
    if (existing) {
      throw new ConflictError('User with this email already exists');
    }

    const passwordHash = await hashPassword(body.password);
    const userId = generateId('user');

    await db.insert(users).values({
      id: userId,
      email: body.email,
      passwordHash,
      name: body.name,
    });

    // Assign platform_admin role if this is the first user
    const userCount = await db.select().from(users);
    if (userCount.length === 1) {
      const adminRole = await db.query.roles.findFirst({
        where: eq(roles.name, ROLES.PLATFORM_ADMIN),
      });
      if (adminRole) {
        await db.insert(userRoles).values({
          userId,
          roleId: adminRole.id,
        });
      }
    }

    // Fetch user roles
    const userRoleRecords = await db
      .select({ roleName: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, userId));

    const roleNames = userRoleRecords.map((r) => r.roleName as Role);

    const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
      sub: userId,
      email: body.email,
      tenantId: null,
      roles: roleNames,
    };

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(userId);

    sendSuccess(reply, { accessToken, refreshToken, user: { id: userId, email: body.email, name: body.name } }, 201);
  });

  fastify.post('/login', async (request, reply) => {
    const body = loginSchema.parse(request.body);

    const user = await db.query.users.findFirst({
      where: eq(users.email, body.email),
    });
    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Account is disabled');
    }

    const valid = await comparePassword(body.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Update last login
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));

    // Fetch user roles
    const userRoleRecords = await db
      .select({ roleName: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, user.id));

    const roleNames = userRoleRecords.map((r) => r.roleName as Role);

    const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      roles: roleNames,
    };

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(user.id);

    sendSuccess(reply, {
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, name: user.name, tenantId: user.tenantId },
    });
  });

  fastify.post('/refresh', async (request, reply) => {
    const { refreshToken } = request.body as { refreshToken: string };
    if (!refreshToken) {
      throw new ValidationError('Refresh token is required');
    }

    const decoded = verifyToken(refreshToken);
    const user = await db.query.users.findFirst({
      where: eq(users.id, decoded.sub),
    });
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    const userRoleRecords = await db
      .select({ roleName: roles.name })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, user.id));

    const roleNames = userRoleRecords.map((r) => r.roleName as Role);

    const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
      sub: user.id,
      email: user.email,
      tenantId: user.tenantId,
      roles: roleNames,
    };

    const accessToken = signAccessToken(payload);
    const newRefreshToken = signRefreshToken(user.id);

    sendSuccess(reply, { accessToken, refreshToken: newRefreshToken });
  });

  fastify.get('/me', async (request, reply) => {
    const authHeader = request.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedError();
    }

    const token = authHeader.slice(7);
    const decoded = verifyToken(token);

    const user = await db.query.users.findFirst({
      where: eq(users.id, decoded.sub),
    });
    if (!user) {
      throw new NotFoundError('User');
    }

    sendSuccess(reply, {
      id: user.id,
      email: user.email,
      name: user.name,
      tenantId: user.tenantId,
      isActive: user.isActive,
      createdAt: user.createdAt,
    });
  });
}

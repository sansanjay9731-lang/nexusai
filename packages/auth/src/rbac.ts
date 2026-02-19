import { ForbiddenError, ROLES } from '@nexus/common';
import type { Role } from '@nexus/common';

export function checkPermission(
  userRoles: Role[],
  requiredPermission: string,
  rolePermissionMap: Map<string, Set<string>>,
): boolean {
  for (const role of userRoles) {
    const permissions = rolePermissionMap.get(role);
    if (permissions?.has(requiredPermission)) {
      return true;
    }
  }
  return false;
}

export function requirePermission(
  userRoles: Role[],
  requiredPermission: string,
  rolePermissionMap: Map<string, Set<string>>,
): void {
  if (!checkPermission(userRoles, requiredPermission, rolePermissionMap)) {
    throw new ForbiddenError(`Missing permission: ${requiredPermission}`);
  }
}

export function isPlatformAdmin(roles: Role[]): boolean {
  return roles.includes(ROLES.PLATFORM_ADMIN);
}

export function isTenantAdmin(roles: Role[]): boolean {
  return roles.includes(ROLES.TENANT_ADMIN);
}

export const UserRole = {
  ADMIN: 'ADMIN',
  CLIENT: 'CLIENT',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export type Permission =
  | 'technique:create'
  | 'technique:read'
  | 'technique:update'
  | 'technique:delete'
  | 'technique:manage'
  | 'music:create'
  | 'music:read'
  | 'music:update'
  | 'music:delete'
  | 'model:create'
  | 'model:read'
  | 'model:update'
  | 'model:delete'
  | 'game:create'
  | 'game:read'
  | 'game:update'
  | 'game:delete'
  | 'library:create'
  | 'library:read'
  | 'library:update'
  | 'library:delete'
  | 'course:create'
  | 'course:read'
  | 'course:update'
  | 'course:delete'
  | 'course:enroll'
  | 'service:create'
  | 'service:read'
  | 'service:update'
  | 'service:delete'
  | 'appointment:create'
  | 'appointment:read'
  | 'appointment:read_own'
  | 'appointment:update'
  | 'appointment:update_own'
  | 'appointment:delete'
  | 'consultation:create'
  | 'consultation:read'
  | 'consultation:read_own'
  | 'consultation:update'
  | 'consultation:update_own'
  | 'consultation:delete'
  | 'casefile:read'
  | 'casefile:create'
  | 'casefile:update'
  | 'casefile:archive'
  | 'user:read'
  | 'user:update'
  | 'profile:read_own'
  | 'profile:update_own';

export const permissionsByRole: Record<UserRole, readonly Permission[]> = {
  ADMIN: [
    'technique:create',
    'technique:read',
    'technique:update',
    'technique:delete',
    'technique:manage',
    'music:create',
    'music:read',
    'music:update',
    'music:delete',
    'model:create',
    'model:read',
    'model:update',
    'model:delete',
    'game:create',
    'game:read',
    'game:update',
    'game:delete',
    'library:create',
    'library:read',
    'library:update',
    'library:delete',
    'course:create',
    'course:read',
    'course:update',
    'course:delete',
    'course:enroll',
    'service:create',
    'service:read',
    'service:update',
    'service:delete',
    'appointment:create',
    'appointment:read',
    'appointment:update',
    'appointment:delete',
    'consultation:create',
    'consultation:read',
    'consultation:update',
    'consultation:delete',
    'casefile:read',
    'casefile:create',
    'casefile:update',
    'casefile:archive',
    'user:read',
    'user:update',
    'profile:read_own',
    'profile:update_own',
  ],
  CLIENT: [
    'technique:read',
    'music:read',
    'model:read',
    'game:read',
    'library:read',
    'course:read',
    'course:enroll',
    'service:read',
    'appointment:create',
    'appointment:read_own',
    'appointment:update_own',
    'consultation:create',
    'consultation:read_own',
    'consultation:update_own',
    'profile:read_own',
    'profile:update_own',
  ],
};

export function hasPermission(
  role: UserRole,
  permission: Permission,
): boolean {
  return permissionsByRole[role].includes(permission);
}

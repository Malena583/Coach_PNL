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
  | 'music:manage'
  | 'music:update'
  | 'music:delete'
  | 'mockup:create'
  | 'mockup:read'
  | 'mockup:manage'
  | 'mockup:update'
  | 'mockup:delete'
  | 'model:create'
  | 'model:read'
  | 'model:update'
  | 'model:delete'
  | 'game:create'
  | 'game:read'
  | 'game:manage'
  | 'game:update'
  | 'game:delete'
  | 'game:read_progress_own'
  | 'game:update_progress_own'
  | 'game:delete_progress_own'
  | 'library:create'
  | 'library:read'
  | 'library:update'
  | 'library:delete'
  | 'library:manage'
  | 'course:create'
  | 'course:read'
  | 'course:manage'
  | 'course:update'
  | 'course:delete'
  | 'course:enroll'
  | 'service:create'
  | 'service:read'
  | 'service:manage'
  | 'service:update'
  | 'service:delete'
  | 'appointment:create'
  | 'appointment:manage'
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
  | 'casefile:delete'
  | 'casefile:read_own'
  | 'casefile:update_own'
  | 'casefile:consent_own'
  | 'casefile:submit_own'
  | 'casefile:revoke_own'
  | 'casefile:request_erasure_own'
  | 'privacy-policy:read'
  | 'privacy-policy:read_active'
  | 'privacy-policy:create'
  | 'user:read'
  | 'user:update'
  | 'profile:read_own'
  | 'profile:update_own'
  | 'inquiry:create'
  | 'inquiry:read_own'
  | 'inquiry:read'
  | 'inquiry:answer';

export const permissionsByRole: Record<UserRole, readonly Permission[]> = {
  ADMIN: [
    'technique:create',
    'technique:read',
    'technique:update',
    'technique:delete',
    'technique:manage',
    'music:create',
    'music:read',
    'music:manage',
    'music:update',
    'music:delete',
    'mockup:create',
    'mockup:read',
    'mockup:manage',
    'mockup:update',
    'mockup:delete',
    'model:create',
    'model:read',
    'model:update',
    'model:delete',
    'game:create',
    'game:read',
    'game:manage',
    'game:update',
    'game:delete',
    'library:create',
    'library:read',
    'library:update',
    'library:delete',
    'library:manage',
    'course:create',
    'course:read',
    'course:manage',
    'course:update',
    'course:delete',
    'service:create',
    'service:read',
    'service:manage',
    'service:update',
    'service:delete',
    'appointment:manage',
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
    'casefile:delete',
    'privacy-policy:read',
    'privacy-policy:read_active',
    'privacy-policy:create',
    'user:read',
    'user:update',
    'profile:read_own',
    'profile:update_own',
    'inquiry:read',
    'inquiry:answer',
  ],
  CLIENT: [
    'technique:read',
    'music:read',
    'mockup:read',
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
    'casefile:read_own',
    'casefile:update_own',
    'casefile:consent_own',
    'casefile:submit_own',
    'casefile:revoke_own',
    'casefile:request_erasure_own',
    'game:read_progress_own',
    'game:update_progress_own',
    'game:delete_progress_own',
    'privacy-policy:read_active',
    'profile:read_own',
    'profile:update_own',
    'inquiry:create',
    'inquiry:read_own',
  ],
};

export function hasPermission(
  role: UserRole,
  permission: Permission,
): boolean {
  return permissionsByRole[role].includes(permission);
}

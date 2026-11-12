/**
 * Roles and authorization (RBAC) — see "Technical architecture" §8 and
 * "Admin frontend spec" §5.
 */
export const ROLES = ['ADMIN', 'OPERATOR', 'VIEWER'] as const;
export type Role = (typeof ROLES)[number];

export interface AuthUser {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
  role: Role;
}

const RANK: Record<Role, number> = { VIEWER: 1, OPERATOR: 2, ADMIN: 3 };

/** Authorization error (403). The backends turn it into a GraphQL error. */
export class AuthorizationError extends Error {
  readonly code = 'FORBIDDEN';
  constructor(message = 'Access denied: insufficient privileges.') {
    super(message);
    this.name = 'AuthorizationError';
  }
}

/** Checks that `user` has at least the `min` role; throws `AuthorizationError` otherwise. */
export function requireRole(user: AuthUser | null, min: Role): AuthUser {
  if (!user) throw new AuthorizationError('Authentification requise.');
  if (RANK[user.role] < RANK[min]) {
    throw new AuthorizationError(`Role ${min} required (you are ${user.role}).`);
  }
  return user;
}

function parseEmails(value: string | undefined): Set<string> {
  return new Set(
    (value ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Resolves an email's role from the environment allowlists (default VIEWER). */
export function resolveRole(email: string): Role {
  const e = email.toLowerCase();
  if (parseEmails(process.env.ADMIN_EMAILS).has(e)) return 'ADMIN';
  if (parseEmails(process.env.OPERATOR_EMAILS).has(e)) return 'OPERATOR';
  return 'VIEWER';
}

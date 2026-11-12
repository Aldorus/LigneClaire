/**
 * Shared authentication & authorization (Architecture §8).
 * Auth: Google OIDC (ID token verification). Authorization: role-based RBAC.
 */
export { ROLES, requireRole, resolveRole, AuthorizationError } from './roles.js';
export type { Role, AuthUser } from './roles.js';
export { authenticateRequest } from './verify.js';

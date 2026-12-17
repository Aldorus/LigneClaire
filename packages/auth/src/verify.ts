import { OAuth2Client } from 'google-auth-library';
import { resolveRole, type AuthUser } from './roles.js';

/**
 * Google token authentication (OIDC). The frontend obtains a Google ID token
 * (JWT) and sends it as `Authorization: Bearer <token>`; it is verified
 * here (Google signature, audience = our client id) and the role is derived from it.
 */

let client: OAuth2Client | undefined;
function getClient(clientId: string): OAuth2Client {
  if (!client) client = new OAuth2Client(clientId);
  return client;
}

// Dev bypass: avoids blocking the apps while Google OIDC is not
// configured. ONLY ENABLE LOCALLY (AUTH_DEV_BYPASS=true) — never in prod.
const DEV_ADMIN: AuthUser = {
  sub: 'dev',
  email: 'dev@localhost',
  name: 'Dev (bypass)',
  role: 'ADMIN',
};

let bypassWarned = false;

/** Authenticates a request from the Authorization header. Null if anonymous. */
export async function authenticateRequest(
  authHeader: string | null | undefined,
): Promise<AuthUser | null> {
  if (process.env.AUTH_DEV_BYPASS === 'true') {
    if (!bypassWarned) {
      console.warn('[auth] AUTH_DEV_BYPASS active — every request is ADMIN (dev only).');
      bypassWarned = true;
    }
    return DEV_ADMIN;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return null;

  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (!token) return null;

  try {
    const ticket = await getClient(clientId).verifyIdToken({ idToken: token, audience: clientId });
    const payload = ticket.getPayload();
    // Roles are granted by email: only trust an address Google has verified.
    if (!payload?.email || payload.email_verified !== true) return null;
    return {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      role: resolveRole(payload.email),
    };
  } catch {
    return null;
  }
}

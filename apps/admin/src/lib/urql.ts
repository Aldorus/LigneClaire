import { Client, cacheExchange, fetchExchange } from 'urql';

const TOKEN_KEY = 'lc_admin_token';

let authToken: string | null = null;
try {
  authToken = localStorage.getItem(TOKEN_KEY);
} catch {
  authToken = null;
}

/** Sets (or clears) the token sent as `Authorization` by urql. */
export function setAuthToken(token: string | null): void {
  authToken = token;
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable: keep the token in memory */
  }
}

export function getAuthToken(): string | null {
  return authToken;
}

/** urql client pointing at the `aggregator` ops API (Google token as Bearer). */
export const urqlClient = new Client({
  url: import.meta.env.VITE_AGGREGATOR_URL ?? 'http://localhost:4001/graphql',
  exchanges: [cacheExchange, fetchExchange],
  fetchOptions: () => (authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : {}),
});

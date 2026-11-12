import { Client, cacheExchange, fetchExchange } from 'urql';

const TOKEN_KEY = 'lc_web_token';

let authToken: string | null = null;
try {
  authToken = localStorage.getItem(TOKEN_KEY);
} catch {
  authToken = null;
}

/** Sets (or clears) the Google token sent as `Authorization` by urql. */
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

/** urql client pointing at the `core` product API (optional Google token as Bearer). */
export const urqlClient = new Client({
  url: import.meta.env.VITE_CORE_URL ?? 'http://localhost:4000/graphql',
  exchanges: [cacheExchange, fetchExchange],
  fetchOptions: () => (authToken ? { headers: { Authorization: `Bearer ${authToken}` } } : {}),
});

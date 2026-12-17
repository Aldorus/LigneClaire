import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Button, Group, Menu } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useQuery } from 'urql';
import { graphql } from '../gql';
import { identifyUser } from './analytics';
import { openConsentBanner, useConsent } from './consent';
import { getAuthToken, setAuthToken } from './urql';

/**
 * OPTIONAL Google authentication (OIDC) for the public web. Signing in
 * only unlocks personalization (persisted preferences) — the site
 * stays usable anonymously, without an auth gate (unlike the admin).
 */

const MeQuery = graphql(`
  query Me {
    me {
      id
      email
      name
      role
      preferences {
        multiSourceOnly
        defaultRangeDays
        contentLangs
        followedTopics
        followedSourceIds
        followedLocations
      }
    }
  }
`);

export interface Preferences {
  multiSourceOnly: boolean;
  defaultRangeDays?: number | null;
  contentLangs: string[];
  followedTopics: string[];
  followedSourceIds: string[];
  followedLocations: string[];
}
export interface Viewer {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  preferences: Preferences;
}

interface AuthContextValue {
  viewer: Viewer | null;
  fetching: boolean;
  configured: boolean;
  signIn: () => void;
  signOut: () => void;
  /** Reloads `me` (after a preferences mutation not normalized by the cache). */
  refetch: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('AuthProvider manquant');
  return ctx;
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

// Marks that a Google session existed → attempt a silent sign-in
// on load (the Google ID token expires quickly and has no refresh token).
const SIGNED_IN_FLAG = 'lc_web_signed_in';
function markSignedIn(on: boolean): void {
  try {
    if (on) localStorage.setItem(SIGNED_IN_FLAG, '1');
    else localStorage.removeItem(SIGNED_IN_FLAG);
  } catch {
    /* storage unavailable */
  }
}
function wasSignedIn(): boolean {
  try {
    return localStorage.getItem(SIGNED_IN_FLAG) === '1';
  } catch {
    return false;
  }
}

interface GoogleIdApi {
  accounts?: {
    id?: {
      initialize: (config: {
        client_id: string;
        callback: (r: { credential: string }) => void;
        auto_select?: boolean;
        itp_support?: boolean;
      }) => void;
      prompt: () => void;
      renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
      disableAutoSelect?: () => void;
    };
  };
}
function gis(): GoogleIdApi | undefined {
  return (window as unknown as { google?: GoogleIdApi }).google;
}

/** Official rendered Google button (reliable, unlike One Tap). */
function GoogleButtonMount() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let tries = 0;
    const timer = setInterval(() => {
      const api = gis();
      if (api?.accounts?.id && ref.current) {
        try {
          api.accounts.id.renderButton(ref.current, {
            theme: 'outline',
            size: 'medium',
            text: 'signin_with',
            shape: 'pill',
          });
        } catch {
          /* ignore */
        }
        clearInterval(timer);
      } else if (++tries > 40) {
        clearInterval(timer);
      }
    }, 250);
    return () => clearInterval(timer);
  }, []);
  return <div ref={ref} />;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [, setToken] = useState<string | null>(getAuthToken());
  const [{ data, fetching }, reexecuteMe] = useQuery({
    query: MeQuery,
    requestPolicy: 'cache-and-network',
  });
  const initialized = useRef(false);
  const consented = useConsent('thirdparty');

  const handleCredential = useCallback(
    (resp: { credential: string }) => {
      setAuthToken(resp.credential);
      setToken(resp.credential);
      markSignedIn(true);
      reexecuteMe({ requestPolicy: 'network-only' });
    },
    [reexecuteMe],
  );

  useEffect(() => {
    // The Google script is third-party: only loaded once the visitor has accepted.
    if (!CLIENT_ID || !consented || initialized.current) return;
    const init = (): boolean => {
      const api = gis();
      if (!api?.accounts?.id) return false;
      // `auto_select`: silently re-issues a fresh credential on load
      // if the user is still signed in to Google and has already consented —
      // keeps the session after a refresh (the Google ID token is short-lived).
      api.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: handleCredential,
        auto_select: true,
        itp_support: true,
      });
      initialized.current = true;
      // Silent sign-in for a user who signed in before
      // (One Tap + auto_select: no UI if a single account has consented).
      if (wasSignedIn()) api.accounts?.id?.prompt?.();
      return true;
    };
    if (!init()) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => init();
      document.head.appendChild(script);
    }
  }, [handleCredential, consented]);

  const refetch = useCallback(() => reexecuteMe({ requestPolicy: 'network-only' }), [reexecuteMe]);
  const signIn = useCallback(() => gis()?.accounts?.id?.prompt(), []);
  const signOut = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    markSignedIn(false);
    gis()?.accounts?.id?.disableAutoSelect?.();
    identifyUser(null);
    reexecuteMe({ requestPolicy: 'network-only' });
  }, [reexecuteMe]);

  // Attach the PostHog events to the signed-in account (internal id, not the email).
  const viewerId = data?.me?.id ?? null;
  useEffect(() => {
    if (viewerId) identifyUser(viewerId);
  }, [viewerId]);

  return (
    <AuthContext.Provider
      value={{
        viewer: data?.me ?? null,
        fetching,
        configured: Boolean(CLIENT_ID),
        signIn,
        signOut,
        refetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/** Auth controls for the header: Google button when signed out, menu otherwise. */
export function AuthControls() {
  const { t } = useTranslation();
  const { viewer, fetching, configured, signOut } = useAuth();
  const consented = useConsent('thirdparty');
  if (!configured) return null;
  // Probable session (stored token or past sign-in) being verified:
  // show nothing rather than "Sign in" to avoid a flash on refresh.
  if (!viewer && fetching && (getAuthToken() !== null || wasSignedIn())) {
    return null;
  }
  if (viewer) {
    return (
      <Menu shadow="md" width={220} position="bottom-end">
        <Menu.Target>
          <Button variant="subtle" size="xs">
            {viewer.name ?? viewer.email}
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{viewer.email}</Menu.Label>
          <Menu.Item onClick={signOut}>{t('header.signOut')}</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    );
  }
  if (!consented) {
    return (
      <Button variant="default" size="xs" radius="xl" onClick={openConsentBanner}>
        {t('consent.signIn')}
      </Button>
    );
  }
  return (
    <Group gap="xs" align="center">
      <GoogleButtonMount />
    </Group>
  );
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Button, Center, Loader, Paper, Stack, Text, Title } from '@mantine/core';
import { useQuery } from 'urql';
import { graphql } from '../gql';
import { identifyOperator } from './analytics';
import { getAuthToken, setAuthToken } from './urql';

/**
 * Google authentication (OIDC) for the admin. The Google button provides an
 * ID token (JWT) sent as a Bearer; the backend verifies it and returns `me`
 * (role included), which drives the RBAC display.
 */

const MeQuery = graphql(`
  query Me {
    me {
      email
      name
      role
    }
  }
`);

interface Viewer {
  email: string;
  name?: string | null;
  role: string;
}

interface AuthContextValue {
  viewer: Viewer | null;
  signIn: () => void;
  signOut: () => void;
  /** true if a Google client is configured (otherwise dev bypass on the backend). */
  configured: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('AuthProvider missing');
  return ctx;
}

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

// Minimal typing of Google Identity Services (no dedicated @types).
interface GoogleIdApi {
  accounts?: {
    id?: {
      initialize: (config: {
        client_id: string;
        callback: (r: { credential: string }) => void;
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

/** Mounts the official Google button (`renderButton`) — reliable, unlike One Tap. */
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
            size: 'large',
            text: 'signin_with',
            shape: 'rectangular',
          });
        } catch {
          /* ignore — the fallback One Tap button stays available */
        }
        clearInterval(timer);
      } else if (++tries > 40) {
        clearInterval(timer); // ~10 s: GIS unavailable, give up (fallback visible)
      }
    }, 250);
    return () => clearInterval(timer);
  }, []);
  return <div ref={ref} />;
}

/** Full screen that replaces the admin while the user is not authenticated. */
function LoginScreen({ onSignIn }: { onSignIn: () => void }) {
  return (
    <Center h="100vh" p="md">
      <Paper withBorder shadow="sm" radius="md" p="xl" maw={380} w="100%">
        <Stack align="center" gap="md">
          <Title order={3}>Ligne Claire — Admin</Title>
          <Text size="sm" c="dimmed" ta="center">
            Sign-in required. Use an authorized Google account.
          </Text>
          <GoogleButtonMount />
          <Button variant="subtle" size="xs" onClick={onSignIn}>
            Sign in (One Tap)
          </Button>
        </Stack>
      </Paper>
    </Center>
  );
}

/** Signed in but without sufficient rights (email outside the ADMIN/OPERATOR allowlist). */
function AccessDenied({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  return (
    <Center h="100vh" p="md">
      <Paper withBorder shadow="sm" radius="md" p="xl" maw={380} w="100%">
        <Stack align="center" gap="md">
          <Title order={4}>Access denied</Title>
          <Text size="sm" c="dimmed" ta="center">
            The account <b>{email}</b> does not have the required rights (OPERATOR or ADMIN). Add
            this email to <code>ADMIN_EMAILS</code>/<code>OPERATOR_EMAILS</code> on the backend.
          </Text>
          <Button variant="light" size="xs" onClick={onSignOut}>
            Switch account
          </Button>
        </Stack>
      </Paper>
    </Center>
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(getAuthToken());
  const [{ data, fetching }, reexecuteMe] = useQuery({
    query: MeQuery,
    requestPolicy: 'cache-and-network',
  });
  const initialized = useRef(false);

  const handleCredential = useCallback(
    (resp: { credential: string }) => {
      setAuthToken(resp.credential);
      setToken(resp.credential);
      reexecuteMe({ requestPolicy: 'network-only' });
    },
    [reexecuteMe],
  );

  useEffect(() => {
    if (!CLIENT_ID || initialized.current) return;

    const init = (): boolean => {
      const api = gis();
      if (!api?.accounts?.id) return false;
      api.accounts.id.initialize({ client_id: CLIENT_ID, callback: handleCredential });
      initialized.current = true;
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
  }, [handleCredential]);

  const signIn = useCallback(() => {
    gis()?.accounts?.id?.prompt();
  }, []);

  const signOut = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    gis()?.accounts?.id?.disableAutoSelect?.();
    identifyOperator(null);
    reexecuteMe({ requestPolicy: 'network-only' });
  }, [reexecuteMe]);

  const viewer = data?.me ?? null;
  // Attach the PostHog events to the signed-in operator.
  useEffect(() => {
    if (viewer) identifyOperator(viewer.email, viewer.role);
  }, [viewer?.email, viewer?.role]); // eslint-disable-line react-hooks/exhaustive-deps
  const configured = Boolean(CLIENT_ID);
  const canUse = viewer != null && (viewer.role === 'ADMIN' || viewer.role === 'OPERATOR');
  // Initial load, or right after sign-in (token set, `me` not back yet).
  const busy = fetching && (data === undefined || (token != null && viewer == null));

  let content: ReactNode;
  if (!configured) {
    content = children; // No Google client → dev bypass on the backend, no gate.
  } else if (canUse) {
    content = children;
  } else if (busy) {
    content = (
      <Center h="100vh">
        <Loader />
      </Center>
    );
  } else if (viewer) {
    content = <AccessDenied email={viewer.email} onSignOut={signOut} />;
  } else {
    content = <LoginScreen onSignIn={signIn} />;
  }

  return (
    <AuthContext.Provider value={{ viewer, signIn, signOut, configured }}>
      {content}
    </AuthContext.Provider>
  );
}

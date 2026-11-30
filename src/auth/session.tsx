import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';

import type { LocalProfile } from './local-auth';
import { localAuth } from './native-auth';

type Session = {
  user?: LocalProfile;
  loading: boolean;
  error: boolean;
  retry: () => void;
  register: typeof localAuth.register;
  login: (email: string, password: string) => Promise<void>;
  updateProfile: (name: string, email: string) => Promise<void>;
  changePassword: typeof localAuth.changePassword;
  logout: () => Promise<void>;
  takeLegacyUpgrade: () => ((isActive: () => boolean) => Promise<void>) | undefined;
};

const SessionContext = createContext<Session | undefined>(undefined);

export function SessionProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<LocalProfile>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const legacyUpgrade = useRef<{ expires: number; run: (isActive: () => boolean) => Promise<void> } | undefined>(undefined);
  const legacyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(legacyTimer.current), []);

  function clearLegacyUpgrade() {
    clearTimeout(legacyTimer.current);
    legacyUpgrade.current = undefined;
  }

  useEffect(() => {
    let active = true;
    if (Platform.OS === 'web') {
      setLoading(false);
      return;
    }
    localAuth.restore().then((profile) => {
      if (active) setUser(profile);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [attempt]);

  return <SessionContext.Provider value={{
    user, loading, error,
    retry: () => { setLoading(true); setError(false); setAttempt((current) => current + 1); },
    register: localAuth.register,
    login: async (email, password) => {
      clearLegacyUpgrade();
      setUser(await localAuth.login(email, password, (run) => {
        legacyUpgrade.current = { expires: Date.now() + 30_000, run };
        legacyTimer.current = setTimeout(clearLegacyUpgrade, 30_000);
      }));
    },
    updateProfile: async (name, email) => setUser(await localAuth.updateProfile(name, email)),
    changePassword: localAuth.changePassword,
    logout: async () => { clearLegacyUpgrade(); await localAuth.logout(); setUser(undefined); },
    takeLegacyUpgrade: () => {
      const upgrade = legacyUpgrade.current;
      clearLegacyUpgrade();
      return upgrade && Date.now() < upgrade.expires ? upgrade.run : undefined;
    },
  }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('Provedor de sessão indisponível.');
  return session;
}

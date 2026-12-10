"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CurrentUser } from "@health-aid/types";
import { api } from "@/lib/api";
import { tokenStore } from "./token-store";

type SessionState =
  | { status: "loading"; user: null }
  | { status: "anonymous"; user: null }
  | { status: "authenticated"; user: CurrentUser };

interface SessionContextValue {
  session: SessionState;
  /** Completes email OTP sign-in and loads the current user. */
  signIn: (email: string, code: string) => Promise<CurrentUser>;
  signOut: () => Promise<void>;
  /** Reloads the current user, e.g. after onboarding. */
  reload: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>({ status: "loading", user: null });

  const loadUser = useCallback(async () => {
    try {
      const user = await api.users.me();
      setSession({ status: "authenticated", user });
    } catch {
      tokenStore.set(null);
      setSession({ status: "anonymous", user: null });
    }
  }, []);

  useEffect(() => {
    // Restore a session from the refresh cookie.
    let active = true;
    void tokenStore.refresh().then((token) => {
      if (!active) return;
      if (token) void loadUser();
      else setSession({ status: "anonymous", user: null });
    });
    return () => {
      active = false;
    };
  }, [loadUser]);

  const signIn = useCallback(async (email: string, code: string) => {
    const result = await api.auth.verifyEmailOtp({ email, code });
    tokenStore.set(result.accessToken);
    const user = await api.users.me();
    setSession({ status: "authenticated", user });
    return user;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.auth.logout();
    } finally {
      tokenStore.set(null);
      setSession({ status: "anonymous", user: null });
    }
  }, []);

  const value = useMemo(() => ({ session, signIn, signOut, reload: loadUser }), [session, signIn, signOut, loadUser]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside <SessionProvider>");
  return value;
}

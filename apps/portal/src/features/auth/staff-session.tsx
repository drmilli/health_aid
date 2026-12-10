"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { StaffMe } from "@health-aid/types";
import { api } from "@/lib/api";
import { tokenStore } from "./token-store";

type Session = { status: "loading"; me: null } | { status: "anonymous"; me: null } | { status: "authenticated"; me: StaffMe };

interface StaffSessionValue {
  session: Session;
  /** After the passkey step: keep the access token and load the account. */
  signIn: (accessToken: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const StaffSessionContext = createContext<StaffSessionValue | null>(null);

export function StaffSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: "loading", me: null });

  useEffect(() => {
    let live = true;
    // Restore from the refresh cookie after a reload.
    tokenStore
      .refresh()
      .then((token) => (token ? api.staffAuth.me() : null))
      .then(
        (me) => { if (live) setSession(me ? { status: "authenticated", me } : { status: "anonymous", me: null }); },
        () => { if (live) setSession({ status: "anonymous", me: null }); },
      );
    return () => { live = false; };
  }, []);

  const signIn = useCallback(async (accessToken: string) => {
    tokenStore.set(accessToken);
    setSession({ status: "authenticated", me: await api.staffAuth.me() });
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.staffAuth.logout();
    } catch {
      // Signed out locally either way; the session also ends on its own after 12 hours.
    } finally {
      tokenStore.set(null);
      setSession({ status: "anonymous", me: null });
    }
  }, []);

  const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut]);
  return <StaffSessionContext.Provider value={value}>{children}</StaffSessionContext.Provider>;
}

export function useStaffSession(): StaffSessionValue {
  const value = useContext(StaffSessionContext);
  if (!value) throw new Error("useStaffSession must be used inside <StaffSessionProvider>");
  return value;
}

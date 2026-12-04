"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { CurrentUser, UserProfile } from "@health-aid/types";
import { api } from "@/lib/api";
import { env } from "@/lib/env";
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
  /** Starts a synthetic demo session (only when NEXT_PUBLIC_DEMO_MODE=true). */
  enterDemo: () => void;
  isDemo: boolean;
  updateDemoProfile: (changes: Partial<UserProfile>) => void;
}

const DEMO_FLAG = "health_aid_demo";

/** Synthetic account for demo mode. Not a real person. */
const demoUser: CurrentUser = {
  id: "demo-user",
  email: "demo.patient@example.com",
  onboardingRequired: false,
  profile: {
    version: 1,
    allergies: ["Penicillin"],
    chronicConditions: ["Hypertension"],
    firstName: "Amaka",
    lastName: "Demo",
    phoneNumber: "+2348000000000",
    phoneVerified: false,
    dateOfBirth: "1992-06-18",
    gender: null,
    city: "Lagos",
    emergencyContactName: "Chuka Demo",
    emergencyContactPhone: "+2348000000001",
  },
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>({ status: "loading", user: null });
  const [isDemo, setIsDemo] = useState(false);
  // Ref keeps callbacks stable so entering demo mode never re-runs session restore.
  const demoRef = useRef(false);

  const loadUser = useCallback(async () => {
    if (demoRef.current) return;
    try {
      const user = await api.users.me();
      setSession({ status: "authenticated", user });
    } catch {
      tokenStore.set(null);
      setSession({ status: "anonymous", user: null });
    }
  }, []);

  useEffect(() => {
    // Restore a demo session (flag only, no personal data) or a real one from the refresh cookie.
    let active = true;
    const restore = async (): Promise<"demo" | string | null> =>
      env.demoMode && sessionStorage.getItem(DEMO_FLAG) === "1" ? "demo" : tokenStore.refresh();
    void restore().then((result) => {
      if (!active) return;
      if (result === "demo") {
        demoRef.current = true;
        setIsDemo(true);
        setSession({ status: "authenticated", user: demoUser });
      } else if (demoRef.current) {
        return;
      } else if (result) {
        void loadUser();
      } else {
        setSession({ status: "anonymous", user: null });
      }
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
      if (!demoRef.current) await api.auth.logout();
    } finally {
      demoRef.current = false;
      sessionStorage.removeItem(DEMO_FLAG);
      setIsDemo(false);
      tokenStore.set(null);
      setSession({ status: "anonymous", user: null });
    }
  }, []);

  const enterDemo = useCallback(() => {
    if (!env.demoMode) return;
    demoRef.current = true;
    sessionStorage.setItem(DEMO_FLAG, "1");
    setIsDemo(true);
    setSession({ status: "authenticated", user: demoUser });
  }, []);

  /** Demo only: applies profile edits locally (real accounts save through the API, then reload). */
  const updateDemoProfile = useCallback((changes: Partial<UserProfile>) => {
    if (!demoRef.current) return;
    setSession((current) =>
      current.status === "authenticated" && current.user.profile
        ? { status: "authenticated", user: { ...current.user, profile: { ...current.user.profile, ...changes, version: current.user.profile.version + 1 } } }
        : current,
    );
  }, []);

  const value = useMemo(
    () => ({ session, signIn, signOut, reload: loadUser, enterDemo, isDemo, updateDemoProfile }),
    [session, signIn, signOut, loadUser, enterDemo, isDemo, updateDemoProfile],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside <SessionProvider>");
  return value;
}

"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { browserDatabase } from "@/lib/supabase/browser";

type AuthState = { ready: boolean; user: User | null; configured: boolean; recovery: boolean };
const AuthContext = createContext<AuthState>({ ready: false, user: null, configured: true, recovery: false });
export const useAnalyst = () => useContext(AuthContext);
export function AnalystProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ ready: false, user: null, configured: true, recovery: false });
  useEffect(() => {
    const db = browserDatabase();
    if (!db) { queueMicrotask(() => setState({ ready: true, user: null, configured: false, recovery: false })); return; }
    const { data } = db.auth.onAuthStateChange((event, session) => {
      setState(previous => ({ ready: true, configured: true, user: session?.user ?? null,
        recovery: event === "PASSWORD_RECOVERY" || (event !== "SIGNED_OUT" && previous.recovery) }));
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return <AuthContext value={state}>{children}</AuthContext>;
}

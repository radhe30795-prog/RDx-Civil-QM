import { createContext, useContext, useCallback, useEffect, useState, type ReactNode } from "react";
import { trpc, getAuthToken, setAuthToken } from "./trpc";

export interface AuthUser {
  id: number;
  username: string;
  name: string;
  role: "admin" | "user";
  plan?: "free" | "pro";
  isActive: number;
  createdAt: string | Date;
}

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  googleLogin: (credential: string) => Promise<void>;
  registerAdmin: (username: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const utils = trpc.useUtils();

  const refresh = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await utils.client.auth.me.query();
      setUser(me as AuthUser);
      localStorage.setItem("rdx-qm-cached-user", JSON.stringify(me));
    } catch (e: any) {
      // Offline / server waking: keep the cached session so the app
      // opens and tests can be entered offline (queued, auto-synced).
      const cached = localStorage.getItem("rdx-qm-cached-user");
      if (cached && !String(e?.message || "").includes("log in")) {
        try { setUser(JSON.parse(cached)); } catch { setUser(null); }
      } else {
        setAuthToken(null);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, [utils]);

  // initial session check
  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await utils.client.auth.login.mutate({ username, password });
    setAuthToken(res.token);
    setUser(res.user as AuthUser);
    localStorage.setItem("rdx-qm-cached-user", JSON.stringify(res.user));
    localStorage.setItem("rdx-qm-cached-user", JSON.stringify(res.user));
    localStorage.setItem("rdx-qm-cached-user", JSON.stringify(res.user));
    await utils.invalidate();
  }, [utils]);

  const googleLogin = useCallback(async (credential: string) => {
    const res = await utils.client.auth.googleLogin.mutate({ credential });
    setAuthToken(res.token);
    setUser(res.user as AuthUser);
    localStorage.setItem("rdx-qm-cached-user", JSON.stringify(res.user));
    localStorage.setItem("rdx-qm-cached-user", JSON.stringify(res.user));
    localStorage.setItem("rdx-qm-cached-user", JSON.stringify(res.user));
    await utils.invalidate();
  }, [utils]);

  const registerAdmin = useCallback(async (username: string, password: string, name: string) => {
    const res = await utils.client.auth.register.mutate({ username, password, name });
    setAuthToken(res.token);
    setUser(res.user as AuthUser);
    localStorage.setItem("rdx-qm-cached-user", JSON.stringify(res.user));
    localStorage.setItem("rdx-qm-cached-user", JSON.stringify(res.user));
    localStorage.setItem("rdx-qm-cached-user", JSON.stringify(res.user));
    await utils.invalidate();
  }, [utils]);

  const logout = useCallback(async () => {
    const token = getAuthToken();
    // Clear locally first — never wait on a waking server to sign out.
    setAuthToken(null);
    localStorage.removeItem("rdx-qm-cached-user");
    setUser(null);
    if (token) utils.client.auth.logout.mutate({ token }).catch(() => {});
    await utils.invalidate();
  }, [utils]);

  return (
    <AuthContext.Provider value={{ user, loading, login, googleLogin, registerAdmin, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

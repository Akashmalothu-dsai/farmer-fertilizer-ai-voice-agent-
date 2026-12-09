import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";
import type { TokenResponse, UserSummary } from "../types";

interface AuthContextValue {
  user: UserSummary | null;
  loading: boolean;
  justLoggedOut: boolean;
  clearJustLoggedOut: () => void;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [justLoggedOut, setJustLoggedOut] = useState(false);

  const clearJustLoggedOut = useCallback(() => {
    setJustLoggedOut(false);
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      setJustLoggedOut(false);
      setUser(null);
    };
    window.addEventListener("auth:unauthorized", onUnauthorized);

    let token: string | null = null;
    try {
      token = localStorage.getItem("auth_token");
    } catch {
      token = null;
    }

    if (!token) {
      setLoading(false);
      return () => window.removeEventListener("auth:unauthorized", onUnauthorized);
    }

    api
      .get<UserSummary>("/auth/me")
      .then(setUser)
      .catch(() => {
        try {
          localStorage.removeItem("auth_token");
        } catch {
          // ignore
        }
        setUser(null);
      })
      .finally(() => setLoading(false));

    return () => window.removeEventListener("auth:unauthorized", onUnauthorized);
  }, []);

  const login = async (username: string, password: string) => {
    const res = await api.post<TokenResponse>("/auth/login", { username, password });
    try {
      localStorage.setItem("auth_token", res.access_token);
    } catch {
      // ignore
    }
    setJustLoggedOut(false);
    setUser(res.user);
  };

  const logout = () => {
    try {
      localStorage.removeItem("auth_token");
    } catch {
      // ignore
    }
    setJustLoggedOut(true);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, justLoggedOut, clearJustLoggedOut, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

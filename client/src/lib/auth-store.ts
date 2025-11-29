import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { User, UserRole } from "@shared/schema";

interface AuthState {
  user: Omit<User, "password" | "refreshToken"> | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (user: Omit<User, "password" | "refreshToken">, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  setUser: (user: Omit<User, "password" | "refreshToken">) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setLoading: (loading: boolean) => void;
  hasRole: (...roles: UserRole[]) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: true,

      login: (user, accessToken, refreshToken) => {
        set({
          user,
          accessToken,
          refreshToken,
          isAuthenticated: true,
          isLoading: false,
        });
      },

      logout: () => {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
        });
      },

      setUser: (user) => {
        set({ user });
      },

      setTokens: (accessToken, refreshToken) => {
        set({ accessToken, refreshToken });
      },

      setLoading: (loading) => {
        set({ isLoading: loading });
      },

      hasRole: (...roles) => {
        const { user } = get();
        return user ? roles.includes(user.role) : false;
      },
    }),
    {
      name: "savi-auth",
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export const apiRequest = async (url: string, options: RequestInit = {}) => {
  const { accessToken, refreshToken, setTokens, logout } = useAuthStore.getState();

  // Allow overriding API base in Vite via VITE_API_BASE. In dev, default to localhost:5000
  const env = (import.meta as any).env ?? {};
  const devDefault = env.DEV ? `http://localhost:5000` : "";
  const base = (env.VITE_API_BASE as string) || devDefault;

  const buildUrl = (path: string) => {
    if (!base) return path;
    // ensure no double slashes
    const cleanBase = base.replace(/\/$/, "");
    return path.startsWith("/") ? `${cleanBase}${path}` : `${cleanBase}/${path}`;
  };

  const headers: HeadersInit = {
    ...(options.headers || {}),
  };

  // If body is not FormData and Content-Type not provided, default to JSON
  if (!(options.body instanceof FormData) && !(headers && (headers as any)["Content-Type"])) {
    (headers as Record<string, string>)["Content-Type"] = "application/json";
  }

  if (accessToken) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${accessToken}`;
  }

  let response = await fetch(buildUrl(url), { ...options, headers });

  if (response.status === 403 && refreshToken) {
    const refreshResponse = await fetch(buildUrl("/api/auth/refresh"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });

    if (refreshResponse.ok) {
      const tokens = await refreshResponse.json();
      setTokens(tokens.accessToken, tokens.refreshToken);
      (headers as Record<string, string>)["Authorization"] = `Bearer ${tokens.accessToken}`;
      response = await fetch(buildUrl(url), { ...options, headers });
    } else {
      logout();
    }
  }

  return response;
};

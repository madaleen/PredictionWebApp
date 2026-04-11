import { createContext, useContext, useEffect, useState } from "react";
import { api, User } from "./api";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (user: User) => void;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function parseStoredUser(): User | null {
  const storedUser = localStorage.getItem("auth_user");
  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(storedUser) as User;
  } catch {
    return null;
  }
}

function isTokenExpired(token: string): boolean {
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) {
      return true;
    }

    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(normalized)) as { exp?: number };

    if (!payload.exp) {
      return false;
    }

    return payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function persistUser(user: User) {
  localStorage.setItem(
    "auth_user",
    JSON.stringify({
      id: user.id,
      username: user.username,
      email: user.email,
      balance: user.balance,
      role: user.role,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      hasApiKey: user.hasApiKey,
    }),
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = () => {
    setUser(null);
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
  };

  const refreshUser = async () => {
    const token = localStorage.getItem("auth_token");
    if (!token || isTokenExpired(token)) {
      logout();
      return;
    }

    const profile = await api.getUserProfile();
    const mergedUser: User = {
      ...profile.user,
      token,
    };

    setUser(mergedUser);
    persistUser(mergedUser);
  };

  useEffect(() => {
    let isMounted = true;

    const bootstrapAuth = async () => {
      const token = localStorage.getItem("auth_token");
      if (!token || isTokenExpired(token)) {
        logout();
        if (isMounted) {
          setIsLoading(false);
        }
        return;
      }

      const storedUser = parseStoredUser();
      if (storedUser && isMounted) {
        setUser({ ...storedUser, token });
      }

      try {
        await refreshUser();
      } catch {
        logout();
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    const unauthorizedListener = () => {
      logout();
    };

    window.addEventListener("auth:unauthorized", unauthorizedListener);
    bootstrapAuth();

    return () => {
      isMounted = false;
      window.removeEventListener("auth:unauthorized", unauthorizedListener);
    };
  }, []);

  const login = (newUser: User) => {
    setUser(newUser);
    if (newUser.token) {
      localStorage.setItem("auth_token", newUser.token);
    }
    persistUser(newUser);
  };

  const updateUser = (data: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...data };
      setUser(updatedUser);
      persistUser(updatedUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        logout,
        updateUser,
        refreshUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

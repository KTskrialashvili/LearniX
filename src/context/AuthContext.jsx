import { createContext, useContext, useEffect, useState } from "react";
import { api, clearSession, storeSession } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem("learnix_token")) {
      setLoading(false);
      return;
    }
    api("/auth/me")
      .then(({ user: account }) => setUser(account))
      .catch(() => {
        clearSession();
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(credentials) {
    const data = await api("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    });
    storeSession(data);
    setUser(data.user);
    return data.user;
  }

  async function register(details) {
    const data = await api("/auth/register", {
      method: "POST",
      body: JSON.stringify(details),
    });
    if (data.requiresEmailConfirmation) return data;
    storeSession(data);
    setUser(data.user);
    return data;
  }

  async function refreshUser() {
    const data = await api("/auth/me");
    setUser(data.user);
    return data.user;
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, refreshUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// oxlint-disable-next-line react/only-export-components
export const useAuth = () => useContext(AuthContext);

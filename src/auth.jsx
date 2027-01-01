import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem("hb_token") || "");
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!token) { setReady(true); return; }
    api("GET", "/api/auth/me", token)
      .then((d) => setUser(d.user))
      .catch(() => { localStorage.removeItem("hb_token"); setToken(""); setUser(null); })
      .finally(() => setReady(true));
  }, [token]);

  const login = useCallback(async (email, password) => {
    const d = await api("POST", "/api/auth/login", null, { email, password });
    // Guard against a malformed response
    if (!d || !d.access_token || !d.user) {
      throw new Error("Invalid login response from server");
    }
    localStorage.setItem("hb_token", d.access_token);
    setToken(d.access_token);
    setUser(d.user);
    return d.user;
  }, []);

  const register = useCallback(async (payload) => {
    const d = await api("POST", "/api/auth/register", null, payload);
    return d.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("hb_token");
    setToken("");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, ready, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }

"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      if (getToken()) {
        try {
          const { user } = await api("/auth/me");
          if (user.role === "admin") setUser(user);
          else setToken(null);
        } catch (err) {
          if (err.status === 401) setToken(null);
        }
      }
      setIsLoaded(true);
    })();
  }, []);

  useEffect(() => {
    const out = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener("rpm-admin:logout", out);
    return () => window.removeEventListener("rpm-admin:logout", out);
  }, []);

  async function login(identifier, password) {
    const { user, token } = await api("/auth/login", { method: "POST", auth: false, body: { identifier, password } });
    if (user.role !== "admin") {
      throw new Error("This account is not an admin. Ask the shop owner to give you admin access.");
    }
    setToken(token);
    setUser(user);
    return user;
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, isLoaded, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/**
 * Context — global KoboToolbox connection state.
 * Wraps the app; consumed by all views via useKobo().
 */
import React, { createContext, useContext, useState, useEffect } from "react";

const KoboCtx = createContext({});

export function KoboProvider({ children }) {
  const [koboToken, setKoboToken] = useState("");
  const [koboUser,  setKoboUser]  = useState(null);

  useEffect(() => {
    const t = sessionStorage.getItem("kobo_token");
    const u = sessionStorage.getItem("kobo_user");
    if (t) setKoboToken(t);
    if (u) { try { setKoboUser(JSON.parse(u)); } catch {} }
  }, []);

  const connect = (token, userData) => {
    sessionStorage.setItem("kobo_token", token);
    sessionStorage.setItem("kobo_user",  JSON.stringify(userData));
    setKoboToken(token);
    setKoboUser(userData);
  };

  const disconnect = () => {
    sessionStorage.removeItem("kobo_token");
    sessionStorage.removeItem("kobo_user");
    setKoboToken("");
    setKoboUser(null);
  };

  return (
    <KoboCtx.Provider value={{ koboToken, koboUser, isLive: !!koboToken, connect, disconnect }}>
      {children}
    </KoboCtx.Provider>
  );
}

export function useKobo() {
  return useContext(KoboCtx);
}

// Legacy export for backwards compat
export { KoboCtx };

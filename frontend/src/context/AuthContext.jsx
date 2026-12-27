import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import api from "../api/client";
import { setAccessToken } from "../api/tokenStore";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const signOut = useCallback(async (silent = false) => {
    try {
      await api.post("/auth/logout");
    } catch {
      /* Local sign-out still completes if offline. */
    }
    setAccessToken(null);
    setUser(null);
    if (!silent) window.location.assign("/login");
  }, []);

  useEffect(() => {
    let active = true;
    api
      .post("/auth/refresh-token")
      .then(({ data }) => {
        if (!active) return;
        setAccessToken(data.accessToken);
        setUser(data.user);
      })
      .catch(() => {
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    const onExpired = () => {
      if (active) {
        setAccessToken(null);
        setUser(null);
      }
    };
    window.addEventListener("kinara:session-expired", onExpired);
    return () => {
      active = false;
      window.removeEventListener("kinara:session-expired", onExpired);
    };
  }, []);

  const login = async (credentials) => {
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/login", credentials);
      setAccessToken(data.accessToken);
      setUser(data.user);
      return data.user;
    } finally {
      setSubmitting(false);
    }
  };
  const register = async (payload) => {
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/register", payload);
      setAccessToken(data.accessToken);
      setUser(data.user);
      return data.user;
    } finally {
      setSubmitting(false);
    }
  };
  const updateUser = (nextUser) => setUser(nextUser);
  const value = useMemo(
    () => ({ user, booting, submitting, login, register, signOut, updateUser }),
    [user, booting, submitting, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};

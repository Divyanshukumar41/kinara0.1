import axios from "axios";
import { getAccessToken, setAccessToken } from "./tokenStore";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});
let refreshPromise = null;
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const url = original?.url || "";
    const isAuthCall = [
      "/auth/login",
      "/auth/register",
      "/auth/refresh-token",
      "/auth/logout",
      "/auth/forgot-password",
      "/auth/reset-password",
    ].some((path) => url.includes(path));
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isAuthCall
    ) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(
              `${api.defaults.baseURL}/auth/refresh-token`,
              {},
              { withCredentials: true, timeout: 15000 },
            )
            .then(({ data }) => {
              setAccessToken(data.accessToken);
              return data.accessToken;
            })
            .finally(() => {
              refreshPromise = null;
            });
        }
        const token = await refreshPromise;
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch (refreshError) {
        setAccessToken(null);
        window.dispatchEvent(new CustomEvent("kinara:session-expired"));
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);
export default api;

import axios from "axios";
import { getAccessToken, setAccessToken, clearAccessToken } from "./auth";

const api = axios.create({
  baseURL: "https://penetration-filing-cute-evening.trycloudflare.com",
  // baseURL: "http://localhost:8000",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest = err.config;

    if (err.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const res = await axios.post(
          "https://penetration-filing-cute-evening.trycloudflare.com/auth/refresh",
          // "http://localhost:8000/auth/refresh",
          {},
          { withCredentials: true }
        );
        const newToken = res.data.access_token;
        setAccessToken(newToken);

        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (error) {
        clearAccessToken();
        return Promise.reject(error);
      }
    }

    return Promise.reject(err);
  }
);

export default api;
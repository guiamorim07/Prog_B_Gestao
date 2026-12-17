import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:3000",
  timeout: 8000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("@ProgBGestao:token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url ?? "");
    if (status === 401 && !url.includes("/login")) {
      localStorage.removeItem("@ProgBGestao:token");
    }
    return Promise.reject(error);
  }
);

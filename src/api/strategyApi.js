import axios from "axios";

const api = axios.create({
  baseURL: "https://etf-public.onrender.com",
});

// ✅ auto attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("etflytics_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
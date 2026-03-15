import axios from "axios";

const API = axios.create({
  baseURL: "https://etf-public.onrender.com",
});

// latest run
export const getLatestRun = () => API.get("/latest-run");

// trades
export const getTrades = (limit = 20) =>
  API.get(`/trades-history?limit=${limit}`);
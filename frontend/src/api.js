import axios from "axios";

export const api = axios.create({
  baseURL: "https://backend-kobomaster.onrender.com/",
  timeout: 20000,
});

// Inject stored token into every request automatically
api.interceptors.request.use(cfg => {
  const token = sessionStorage.getItem("kobo_token");
  if (token) cfg.headers["x-kobo-token"] = token;
  return cfg;
});

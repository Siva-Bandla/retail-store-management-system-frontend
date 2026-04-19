import axios from "axios";
import { setOfflineMode } from "../services/offlineService";

const API_BASE_URL = "http://localhost:8080/retail-store";
const AUTH_REFRESH_URL = `${API_BASE_URL}/api/auth/refresh`;

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

const getAccessToken = () => localStorage.getItem("accessToken");
const getRefreshToken = () => localStorage.getItem("refreshToken");
const clearAuthTokens = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  delete API.defaults.headers.common.Authorization;
};

const isAuthRequest = (url) => {
  if (!url) return false;
  return (
    url.includes("/api/auth/login") ||
    url.includes("/api/auth/refresh") ||
    url.includes("/api/auth/logout")
  );
};

const initialToken = getAccessToken();
if (initialToken) {
  API.defaults.headers.common.Authorization = `Bearer ${initialToken}`;
}

let refreshTokenPromise = null;

const parseJwt = (token) => {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

const isAccessTokenExpiring = (token) => {
  const payload = parseJwt(token);
  if (!payload?.exp) return false;
  const expiryMs = payload.exp * 1000;
  const bufferMs = 30 * 1000;
  return Date.now() + bufferMs >= expiryMs;
};

const isTransientRefreshError = (error) => {
  return (
    !error.response ||
    error.code === "ERR_NETWORK" ||
    error.message === "Network Error" ||
    (error.response?.status >= 500 && error.response?.status <= 599)
  );
};

const refreshAccessToken = async () => {
  if (refreshTokenPromise) {
    return refreshTokenPromise;
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearAuthTokens();
    window.location.href = "/login";
    throw new Error("Missing refresh token");
  }

  refreshTokenPromise = axios
    .post(AUTH_REFRESH_URL, { refreshToken })
    .then((res) => {
      const newAccessToken = res.data.accessToken;
      if (!newAccessToken) {
        throw new Error("Unable to refresh access token");
      }
      localStorage.setItem("accessToken", newAccessToken);
      API.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
      return newAccessToken;
    })
    .catch((refreshError) => {
      if (isTransientRefreshError(refreshError)) {
        setOfflineMode(true);
      } else {
        clearAuthTokens();
        window.location.href = "/login";
      }
      throw refreshError;
    })
    .finally(() => {
      refreshTokenPromise = null;
    });

  return refreshTokenPromise;
};

API.interceptors.request.use(
  async (req) => {
    setOfflineMode(false);
    const token = getAccessToken();

    if (token && isAccessTokenExpiring(token) && !isAuthRequest(req.url)) {
      try {
        const newToken = await refreshAccessToken();
        req.headers = req.headers || {};
        req.headers.Authorization = `Bearer ${newToken}`;
      } catch {
        return Promise.reject(new Error("Unable to refresh expired access token"));
      }
    }

    req.headers = req.headers || {};

    if (token) {
      req.headers.Authorization = `Bearer ${getAccessToken()}`;
      API.defaults.headers.common.Authorization = `Bearer ${getAccessToken()}`;
    } else {
      delete req.headers.Authorization;
      delete API.defaults.headers.common.Authorization;
    }

    return req;
  },
  (error) => {
    setOfflineMode(true);
    return Promise.reject(error);
  }
);

API.interceptors.response.use(
  (response) => {
    setOfflineMode(false);
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const isNetworkError =
      !error.response ||
      error.code === "ERR_NETWORK" ||
      error.message === "Network Error";

    const isServerError =
      error.response?.status >= 500 && error.response?.status <= 599;

    if (isNetworkError || isServerError) {
      setOfflineMode(true);
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      if (isAuthRequest(originalRequest.url) || originalRequest._retry) {
        clearAuthTokens();
        window.location.href = "/login";
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      try {
        const newAccessToken = await refreshAccessToken();

        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        return API(originalRequest);
      } catch (refreshError) {
        if (isTransientRefreshError(refreshError)) {
          return Promise.reject(refreshError);
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default API;

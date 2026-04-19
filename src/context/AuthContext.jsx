import { createContext, useContext, useState, useEffect } from "react";
import API from "../services/api";
import { setOfflineMode } from "../services/offlineService";

const AuthContext = createContext();

const setApiAuthToken = (token) => {
    if (token) {
        API.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
        delete API.defaults.headers.common.Authorization;
    }
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const decodeToken = (token) => {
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
        } catch (err) {
            console.error("Invalid token", err);
            return null;
        }
    };

    const normalizeUserFromPayload = (token, payload) => {
        const roles = payload.roles
            ? Array.isArray(payload.roles)
                ? payload.roles
                : [payload.roles]
            : [];

        const role = payload.role || roles[0] || null;

        return {
            token,
            email: payload.sub || payload.email || null,
            userId: payload.userId || payload.id || null,
            role,
            roles,
            isAdmin:
                role === "ADMIN" ||
                role === "ROLE_ADMIN" ||
                roles.includes("ADMIN") ||
                roles.includes("ROLE_ADMIN"),
        };
    };

    useEffect(() => {
        const initializeAuth = async () => {
            const accessToken = localStorage.getItem("accessToken");
            const refreshToken = localStorage.getItem("refreshToken");

            if (!refreshToken) {
                if (accessToken) {
                    localStorage.removeItem("accessToken");
                }
                setLoading(false);
                return;
            }

            const payload = accessToken ? decodeToken(accessToken) : null;
            const isAccessTokenValid = payload?.exp ? Date.now() / 1000 < payload.exp : false;

            if (accessToken && payload) {
                setApiAuthToken(accessToken);
                setUser(normalizeUserFromPayload(accessToken, payload));
            }

            if (accessToken && payload && isAccessTokenValid) {
                setLoading(false);
                return;
            }

            try {
                const response = await API.post("/api/auth/refresh", { refreshToken });
                const newAccessToken = response.data.accessToken;

                if (newAccessToken) {
                    localStorage.setItem("accessToken", newAccessToken);
                    setApiAuthToken(newAccessToken);
                    const newPayload = decodeToken(newAccessToken);
                    if (newPayload) {
                        setUser(normalizeUserFromPayload(newAccessToken, newPayload));
                    }
                }
            } catch (err) {
                if (!err.response || err.code === "ERR_NETWORK" || err.message === "Network Error" || (err.response?.status >= 500 && err.response?.status <= 599)) {
                    setOfflineMode(true);
                } else {
                    localStorage.clear();
                    setApiAuthToken(null);
                    setUser(null);
                }
            } finally {
                setLoading(false);
            }
        };

        initializeAuth();
    }, []);

    const login = async (email, password) => {
        try {
            const res = await API.post("/api/auth/login", { email, password });
            const { accessToken, refreshToken } = res.data;

            localStorage.setItem("accessToken", accessToken);
            localStorage.setItem("refreshToken", refreshToken);
            setApiAuthToken(accessToken);

            const payload = decodeToken(accessToken);
            setUser(normalizeUserFromPayload(accessToken, payload));
        } catch (err) {
            if (!err.response || err.code === "ERR_NETWORK" || err.message === "Network Error" || (err.response?.status >= 500 && err.response?.status <= 599)) {
                setOfflineMode(true);
            }
            throw err;
        }
    };

    const logout = async () => {
        try {
            await API.post("/api/auth/logout");
        } catch (err) {
            if (!err.response || err.code === "ERR_NETWORK" || err.message === "Network Error" || (err.response?.status >= 500 && err.response?.status <= 599)) {
                setOfflineMode(true);
            }
            console.error("Logout error:", err);
        }

        localStorage.clear();
        setApiAuthToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, setUser, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within AuthProvider");
    }

    return context;
};

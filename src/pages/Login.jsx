import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useOffline } from "../context/OfflineContext";
import OfflineFallback from "../components/OfflineFallback";
import { parseApiError } from "../utils/parseApiError";
import "./Form.css";

function Login() {
    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [errors, setErrors] = useState({});
    const [success, setSuccess] = useState("");

    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = location.state?.from || "/";
    const { isOffline } = useOffline();

    if (isOffline) {
        return (
            <div className="page-container">
                <OfflineFallback message="Login is unavailable while backend is unplugged." />
            </div>
        );
    }

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm({ ...form, [name]: value });

        setErrors((prev) => ({
            ...prev,
            [name]: ""
        }));
    };

    const validate = () => {
        const newErrors = {};

        if (!form.email.trim()) {
            newErrors.email = "Email is required";
        }

        if (!form.password) {
            newErrors.password = "Password is required";
        }

        return newErrors;
    };

    const handleLogin = async () => {
        setErrors({});
        setSuccess("");

        if (isOffline) {
            setErrors({ form: "Cannot log in while backend is unplugged." });
            return;
        }

        const validationErrors = validate();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        try {
            await login(form.email, form.password);

            setSuccess("Login successful!");

            setForm({
                email: "",
                password: ""
            });

            setTimeout(() => {
                navigate(from);
            }, 100);

        } catch (err) {
            const fieldErrors = parseApiError(err);

            if (fieldErrors.general) {
                fieldErrors.form = fieldErrors.general;
                delete fieldErrors.general;
            }

            setErrors(fieldErrors);
        }
    };

    return (
        <div className="form-container">
            <h2>Login</h2>

            {success && <p className="success-text">{success}</p>}
            {errors.form && <p className="error-text">{errors.form}</p>}

            <input
                className="form-input"
                name="email"
                placeholder="Email"
                value={form.email}
                onChange={handleChange}
            />
            {errors.email && <p className="field-error-text">{errors.email}</p>}

            <input
                className="form-input"
                type="password"
                name="password"
                placeholder="Password"
                value={form.password}
                onChange={handleChange}
            />
            {errors.password && <p className="field-error-text">{errors.password}</p>}

            <div style={{ textAlign: "right", marginBottom: "1px" }}>
                <span
                    className="link-text"
                    onClick={() => navigate("/reset-password")}
                    style={{ fontSize: "13px", color: "#0e6bb7" }}
                >
                    Forgot Password?
                </span>
            </div>

            <button onClick={handleLogin}>
                Login
            </button>

            <p style={{ marginTop: "15px" }}>
                Don't have an account?{" "}
                <span
                    className="link-text"
                    onClick={() => navigate("/register")}
                >
                    Register
                </span>
            </p>
        </div>
    );
}

export default Login;
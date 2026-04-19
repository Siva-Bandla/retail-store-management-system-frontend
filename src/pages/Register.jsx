import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { useOffline } from "../context/OfflineContext";
import OfflineFallback from "../components/OfflineFallback";
import { parseApiError } from "../utils/parseApiError";
import "./Form.css";

function Register() {
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        phone: "",
        role: "CUSTOMER",
        securityQuestion: "",
        securityAnswer: "",
    });

    const [errors, setErrors] = useState({});
    const [success, setSuccess] = useState("");

    const { isOffline } = useOffline();
    const navigate = useNavigate();

    if (isOffline) {
        return (
            <div className="page-container">
                <OfflineFallback message="Registration is unavailable while backend is unplugged." />
            </div>
        );
    }

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm({ ...form, [name]: value });

        // clear field error while typing
        setErrors((prev) => ({
            ...prev,
            [name]: ""
        }));
    };

    const isStrongPassword = (password) => {
        const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
        return regex.test(password);
    };

    const validate = () => {
        const newErrors = {};

        if (!form.name.trim()) newErrors.name = "Name is required";

        if (!form.email.trim()) {
            newErrors.email = "Email is required";
        } else if (!form.email.includes("@")) {
            newErrors.email = "Invalid email format";
        }

        if (!form.password) {
            newErrors.password = "Password is required";
        } else if (!isStrongPassword(form.password)) {
            newErrors.password =
                "Min 8 chars, uppercase, lowercase, number, special char required";
        }

        if (!form.phone.trim()) {
            newErrors.phone = "Phone is required";
        }

        if (!form.securityQuestion) {
            newErrors.securityQuestion = "Select a security question";
        }

        if (!form.securityAnswer.trim()) {
            newErrors.securityAnswer = "Security answer is required";
        }

        return newErrors;
    };

    const handleRegister = async () => {
        setErrors({});
        setSuccess("");

        if (isOffline) {
            setErrors({ form: "Cannot register while backend is offline." });
            return;
        }

        const validationErrors = validate();
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        try {
            await API.post("/users/register", form);

            setSuccess("Registration successful! Redirecting...");

            setForm({
                name: "",
                email: "",
                password: "",
                phone: "",
                role: "CUSTOMER",
                securityQuestion: "",
                securityAnswer: "",
            });

            setTimeout(() => navigate("/login"), 1500);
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
            <h2>Register</h2>

            {errors.form && <p className="error-text">{errors.form}</p>}
            {success && <p className="success-text">{success}</p>}

            <input
                className="form-input"
                type="text"
                name="name"
                placeholder="Name"
                value={form.name}
                onChange={handleChange}
            />
            {errors.name && <p className="field-error-text">{errors.name}</p>}

            <input
                className="form-input"
                type="email"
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

            <input
                className="form-input"
                type="tel"
                name="phone"
                placeholder="Phone"
                value={form.phone}
                onChange={handleChange}
            />
            {errors.phone && <p className="field-error-text">{errors.phone}</p>}

            <select
                className="form-input"
                name="securityQuestion"
                value={form.securityQuestion}
                onChange={handleChange}
            >
                <option value="">Select Security Question</option>
                <option value="What is your pet name?">What is your pet name?</option>
                <option value="What is your favorite food?">What is your favorite food?</option>
                <option value="What is your birth city?">What is your birth city?</option>
            </select>
            {errors.securityQuestion && (
                <p className="field-error-text">{errors.securityQuestion}</p>
            )}

            <input
                className="form-input"
                type="text"
                name="securityAnswer"
                placeholder="Security Answer"
                value={form.securityAnswer}
                onChange={handleChange}
            />
            {errors.securityAnswer && (
                <p className="field-error-text">{errors.securityAnswer}</p>
            )}

            <button onClick={handleRegister} disabled={isOffline}>
                Register
            </button>

            <p style={{ marginTop: "15px" }}>
                Already have an account?{" "}
                <span className="link-text" onClick={() => navigate("/login")}>
                    Login
                </span>
            </p>
        </div>
    );
}

export default Register;
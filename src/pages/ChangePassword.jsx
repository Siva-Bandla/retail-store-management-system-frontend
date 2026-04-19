import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useOffline } from "../context/OfflineContext";
import OfflineFallback from "../components/OfflineFallback";
import { parseApiError } from "../utils/parseApiError";
import "./Form.css";

function ChangePassword() {
    const { user, loading: authLoading } = useAuth();

    const [form, setForm] = useState({
        oldPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const navigate = useNavigate();
    const { isOffline } = useOffline();

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!authLoading) {
            setLoading(false);
        }
    }, [authLoading]);

    // Live validation states
    const [passwordError, setPasswordError] = useState("");
    const [confirmError, setConfirmError] = useState("");

    const isStrongPassword = (password) => {
        const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
        return regex.test(password);
    };

    const handleCancel = () => {
        navigate("/");
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        const updatedForm = { ...form, [name]: value };
        setForm(updatedForm);

        setError("");
        setMessage("");

        // LIVE VALIDATION
        // New Password validation
        if (name === "newPassword") {
            if (!value) {
                setPasswordError("");
            } else if (!isStrongPassword(value)) {
                setPasswordError(
                    "Weak password (min 8 chars, uppercase, lowercase, number, special char)"
                );
            } else {
                setPasswordError("");
            }

            // also re-check confirm password when new changes
            if (updatedForm.confirmPassword && value !== updatedForm.confirmPassword) {
                setConfirmError("Passwords do not match");
            } else {
                setConfirmError("");
            }
        }

        // Confirm Password validation
        if (name === "confirmPassword") {
            if (!value) {
                setConfirmError("");
            } else if (value !== updatedForm.newPassword) {
                setConfirmError("Passwords do not match");
            } else {
                setConfirmError("");
            }
        }
    };

    const isUpdateDisabled =
        !!passwordError ||
        !!confirmError ||
        !form.oldPassword ||
        !form.newPassword ||
        !form.confirmPassword;

    if (authLoading || loading) {
        return (
            <div className="form-container">
                <h2>Change Password</h2>
                <p>Loading... ⏳</p>
            </div>
        );
    }

    if (isOffline) {
        return (
            <div className="page-container">
                <OfflineFallback message="Password change is unavailable while backend is unplugged." />
            </div>
        );
    }

    const handleSubmit = async () => {
        if (isOffline) {
            setError("Cannot change password while backend is unplugged.");
            return;
        }

        if (!user?.userId) {
            setError("You must be logged in to change your password.");
            return;
        }

        // Final validation before API call
        if (isUpdateDisabled) {
            setError("Please fix validation errors");
            return;
        }

        if (!form.oldPassword) {
            setError("Old password is required");
            return;
        }

        setError("");
        setMessage("");
        setIsSubmitting(true);

        try {
            await API.put(`/users/${user.userId}/change-password`, form);

            setMessage("Password changed successfully");

            setForm({
                oldPassword: "",
                newPassword: "",
                confirmPassword: ""
            });

            setPasswordError("");
            setConfirmError("");
        } catch (err) {
            const fieldErrors = parseApiError(err);
            setError(fieldErrors.form || fieldErrors.general || Object.values(fieldErrors).join(", ") || "Failed to change password");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="form-container">
            <h2>Change Password</h2>

            {message && <p className="success-text">{message}</p>}

            <input
                type="password"
                name="oldPassword"
                placeholder="Old Password"
                value={form.oldPassword}
                onChange={handleChange}
                disabled={isSubmitting}
            />

            <input
                type="password"
                name="newPassword"
                placeholder="New Password"
                value={form.newPassword}
                onChange={handleChange}
                disabled={isSubmitting}
            />
            {passwordError && <p className="info-text">{passwordError}</p>}

            <input
                type="password"
                name="confirmPassword"
                placeholder="Confirm Password"
                value={form.confirmPassword}
                onChange={handleChange}
                disabled={isSubmitting}
            />
            {confirmError && <p className="info-text">{confirmError}</p>}

            <div className="form-actions">
                <button
                    onClick={handleSubmit}
                    disabled={isOffline || isUpdateDisabled || isSubmitting}
                >
                    {isSubmitting ? "Updating..." : "Update Password"}
                </button>

                <button
                    className="cancel-btn"
                    onClick={handleCancel}
                >
                    Cancel
                </button>

            </div>

            {error && <p className="error-text">{error}</p>}

        </div>
    );
}

export default ChangePassword;
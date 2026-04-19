import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { useOffline } from "../context/OfflineContext";
import OfflineFallback from "../components/OfflineFallback";
import { parseApiError } from "../utils/parseApiError";
import "./Form.css";

function ForgotPassword() {
    const [form, setForm] = useState({
        email: "",
        securityAnswer: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [step, setStep] = useState(1);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [confirmError, setConfirmError] = useState("");

    const navigate = useNavigate();
    const { isOffline } = useOffline();

    const isResetDisabled =
        !!passwordError ||
        !!confirmError ||
        !form.newPassword ||
        !form.confirmPassword;

    const isVerifyDisabled = !form.email || !form.securityAnswer;

    const isStrongPassword = (password) => {
        const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;
        return regex.test(password);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        const updatedForm = { ...form, [name]: value };
        setForm(updatedForm);

        setError("");
        setSuccess("");

        // LIVE VALIDATION (only in step 2)
        if (step === 2) {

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

                // re-check confirm password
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
        }
    };

    // STEP 1: verify security answer
    const verifyAnswer = async () => {
        setError("");

        try {
            const res = await API.post("/users/verify-security-answer", {
                email: form.email,
                securityAnswer: form.securityAnswer
            });

            // console.log("RESPONSE:", res);
            // console.log("DATA:", res.data);

            if (res.data.verified) {
                setStep(2);
                setPasswordError("");
                setConfirmError("");
            } else {
                setError("Incorrect security answer");
            }
        } catch (err) {
            const fieldErrors = parseApiError(err);
            setError(fieldErrors.form || fieldErrors.general || "Server error. Please try again.");
        }
    };

    const handleCancel = () => {
        navigate("/login");
    };

    // STEP 2: reset password
    const resetPassword = async () => {
        setError("");
        if (isOffline) {
            setError("Cannot reset password while backend is unplugged.");
            return;
        }
        // Block if validation errors exist
        if (isResetDisabled) {
            setError("Please fix validation errors");
            return;
        }

        try {
            const res = await API.post("/users/reset-password", {
                email: form.email,
                newPassword: form.newPassword
            });

            if (res.status === 200) {
                setSuccess("Password reset successful!");

                setTimeout(() => {
                    navigate("/login");
                }, 1500);
            } else {
                setError("Password reset failed");
            }
        } catch (err) {
            const fieldErrors = parseApiError(err);
            setError(fieldErrors.form || fieldErrors.general || "Server error. Please try again.");
        }
    };

    if (isOffline) {
        return (
            <div className="page-container">
                <OfflineFallback message="Password reset is unavailable while backend is unplugged." />
            </div>
        );
    }

    return (
        <div className="form-container">
            <h2>Password Reset</h2>

            {success && <p className="success-text">{success}</p>}

            {/* STEP 1 */}
            {step === 1 && (
                <>
                    <input
                        className="form-input"
                        name="email"
                        value={form.email}
                        placeholder="Email"
                        onChange={handleChange}
                    />

                    <input
                        className="form-input"
                        name="securityAnswer"
                        value={form.securityAnswer}
                        placeholder="Security Answer"
                        onChange={handleChange}
                    />

                    <button onClick={verifyAnswer} disabled={isOffline || isVerifyDisabled}>
                        Verify
                    </button>
                </>
            )}

            {/* STEP 2 */}
            {step === 2 && (
                <>
                    <input
                        className="form-input"
                        type="password"
                        name="newPassword"
                        value={form.newPassword}
                        placeholder="New Password"
                        onChange={handleChange}
                    />
                    {passwordError && (
                        <p className="info-text">{passwordError}</p>
                    )}

                    <input
                        className="form-input"
                        type="password"
                        name="confirmPassword"
                        value={form.confirmPassword}
                        placeholder="Confirm Password"
                        onChange={handleChange}
                    />
                    {confirmError && (
                        <p className="info-text">{confirmError}</p>
                    )}

                    <div className="form-actions">
                        <button
                            onClick={resetPassword}
                            disabled={isOffline || isResetDisabled}
                        >
                            Reset Password
                        </button>
                        
                        <button
                            className="cancel-btn"
                            onClick={handleCancel}
                        >
                            Cancel
                        </button>
                    </div>
                </>
            )}

            {error && <p className="error-text">{error}</p>}
        </div>
    );
}

export default ForgotPassword;
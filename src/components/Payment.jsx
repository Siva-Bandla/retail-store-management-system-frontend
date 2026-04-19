import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import API from "../services/api";
import OfflineFallback from "./OfflineFallback";
import { useOffline } from "../context/OfflineContext";
import "../pages/Form.css";

function Payment() {
    const location = useLocation();
    const navigate = useNavigate();
    const { isOffline } = useOffline();
    const [method, setMethod] = useState("CARD");
    const [methods, setMethods] = useState([]);
    const [error, setError] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);

    const query = new URLSearchParams(location.search);
    const orderIdFromQuery = query.get("orderId");
    const amountFromQuery = query.get("amount");
    const orderId = location.state?.orderId ?? (orderIdFromQuery ? Number(orderIdFromQuery) : "");
    const amount = location.state?.amount ?? (amountFromQuery ? Number(amountFromQuery) : "");

    useEffect(() => {
        const loadMethods = async () => {
            try {
                const res = await API.get("/payments/methods");
                setMethods(res.data || []);
            } catch (err) {
                console.error("Failed to load payment methods", err);
            }
        };

        loadMethods();
    }, []);

    const paymentIcons = {
        card: "💳",
        upi: "📱",
        wallet: "👛",
        net_banking: "🏦",
    };

    const handlePayment = async () => {
        if (isOffline) {
            setError("Cannot complete payment while the backend is unplugged.");
            return;
        }

        if (!orderId) {
            setError("Order ID is missing. Please go back to the cart and try again.");
            return;
        }

        setError("");
        setIsProcessing(true);

        try {
            const res = await API.post("/payments", {
                orderId,
                paymentMethod: method,
            });

            const paymentStatus = (res?.data?.paymentStatus || "").toString().toLowerCase();
            if (paymentStatus === "success" || paymentStatus === "SUCCESS") {
                navigate("/orders");
                return;
            }

            setError(
                res?.data?.paymentStatus
                    ? `Payment failed with status: ${res.data.paymentStatus}`
                    : "Payment failed. Please choose another method or try again."
            );
        } catch (err) {
            console.error("Payment failed:", err);
            const apiMessage = err.response?.data?.message || err.response?.data?.error;
            setError(
                apiMessage || "Payment could not be completed. Please retry when the backend is available."
            );
        } finally {
            setIsProcessing(false);
        }
    };

    if (isOffline) {
        return <OfflineFallback message="Payment is unavailable while backend is unplugged." />;
    }

    return (
        <div style={{ padding: "24px", maxWidth: "520px", margin: "20px auto", background: "var(--surface)", borderRadius: "16px", boxShadow: "0 20px 40px rgba(15,23,42,0.08)", color: "var(--text)" }}>
            <h2 style={{ marginBottom: "16px" }}>Complete Payment</h2>
            <div style={{ display: "grid", gap: "18px", textAlign: "left" }}>

                {/* ORDER ID (READ-ONLY CARD) */}
                <div style={{ display: "grid", gap: "6px" }}>
                    <label style={{ fontWeight: 600 }}>Order ID</label>
                    <div
                        style={{
                            padding: "8px 14px",
                            borderRadius: "12px",
                            background: "var(--surface-muted)",
                            border: "1px solid var(--surface-border)",
                            color: "var(--text-h)",
                            fontWeight: 600,
                        }}
                    >
                        {orderId}
                    </div>
                </div>

                {/* AMOUNT (READ-ONLY CARD - HIGHLIGHTED) */}
                <div style={{ display: "grid", gap: "6px" }}>
                    <label style={{ fontWeight: 600 }}>Amount</label>
                    <div
                        style={{
                            padding: "8px 14px",
                            borderRadius: "12px",
                            background: "var(--surface-strong)",
                            border: "1px solid var(--surface-border)",
                            color: "var(--link)",
                            fontWeight: 700,
                            fontSize: "1.1rem",
                        }}
                    >
                        ₹{amount}
                    </div>
                </div>

                {/* PAYMENT METHOD (INTERACTIVE FIELD) */}
                <div style={{ display: "grid", gap: "6px" }}>
                    <label style={{ fontWeight: 600 }}>Payment Method</label>
                    <select
                        className="form-select"
                        value={method}
                        onChange={(e) => setMethod(e.target.value)}
                        style={{
                            borderRadius: "12px",
                            padding: "10px",
                            textAlign: "left",
                            background: "var(--input-bg)",
                        }}
                    >
                        {methods.map((m) => (
                            <option key={m} value={m.toUpperCase()}>
                                {paymentIcons[m] || "💰"} {m.replace("_", " ").toUpperCase()}
                            </option>
                        ))}
                    </select>
                </div>
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                    <button onClick={handlePayment} disabled={isProcessing} style={{ padding: "14px 22px", background: isProcessing ? "var(--button-bg-muted)" : "var(--button-bg-primary)", color: "white", border: "none", borderRadius: "999px", cursor: isProcessing ? "not-allowed" : "pointer" }}>
                        {isProcessing ? "Processing payment..." : "Proceed to Pay"}
                    </button>
                    <button onClick={() => navigate("/orders")} style={{ padding: "14px 22px", background: "#86888e", color: "white", border: "1px solid var(--surface-border)", borderRadius: "999px", cursor: "pointer" }}>Back to Orders</button>
                </div>
                {error && <p style={{ color: "#d62b2b", marginTop: "0" }}>{error}</p>}
            </div>
        </div>
    );
}

export default Payment;

import { useState, useRef, useEffect } from "react";

export default function useStatus() {
  const [statusMessage, setStatusMessage] = useState("");
  const [statusType, setStatusType] = useState(""); // success | error
  const timerRef = useRef(null);

  const clearStatus = () => {
    clearTimer();
    setStatusMessage("");
    setStatusType("");
  };

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const showStatus = (type, message) => {
    clearTimer();

    setStatusType(type);
    setStatusMessage(message);

    timerRef.current = setTimeout(() => {
      setStatusMessage("");
      setStatusType("");
      timerRef.current = null;
    }, 3000);
  };

  const showSuccess = (msg) => showStatus("success", msg);
  const showError = (msg) => showStatus("error", msg);

  // cleanup on unmount
  useEffect(() => {
    return () => clearTimer();
  }, []);

  const StatusUI = statusMessage ? (
    <div
      style={{
        display: "inline-block",
        maxWidth: "90%",
        whiteSpace: "normal",
        wordBreak: "break-word",
        margin: "20px auto",
        padding: "12px 10px",
        background:
          statusType === "success"
            ? "var(--success-bg)"
            : "var(--danger-bg)",
        color:
          statusType === "success"
            ? "var(--success-text)"
            : "#fff",
        borderRadius: "12px",
        border:
          statusType === "success"
            ? "1px solid #10b981"
            : "1px solid #b91c1c",
        textAlign: "center",
      }}
    >
      {statusMessage}
    </div>
  ) : null;

  return {
    showSuccess,
    showError,
    clearStatus,
    StatusUI,
  };
}
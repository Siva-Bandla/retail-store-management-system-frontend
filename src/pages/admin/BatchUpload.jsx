import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useOffline } from "../../context/OfflineContext";
import OfflineFallback from "../../components/OfflineFallback";
import API from "../../services/api";
import useStatus from "../../hooks/useStatus";
import "../Form.css";

function BatchUpload() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isOffline } = useOffline();
  const { showSuccess, showError, StatusUI } = useStatus();

  const [productFile, setProductFile] = useState(null);
  const [stockFile, setStockFile] = useState(null);
  const [productUploading, setProductUploading] = useState(false);
  const [stockUploading, setStockUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Brief loading to match other pages
    const timer = setTimeout(() => setLoading(false), 200);
    return () => clearTimeout(timer);
  }, []);

  // Check if user is admin
  const isAdmin = () => {
    if (!user) return false;
    const roles = user.roles || [];
    return (
      user.role === "ADMIN" ||
      user.role === "ROLE_ADMIN" ||
      roles.includes("ADMIN") ||
      roles.includes("ROLE_ADMIN")
    );
  };

  if (loading) {
    return (
      <div className="page-container" style={{ background: "var(--surface)", color: "var(--text)" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "200px"
          }}
        >
          <h3>Loading Batch Upload... ⏳</h3>
        </div>
      </div>
    );
  }

  if (isOffline) {
    return (
      <div className="page-container" style={{ background: "var(--surface)", color: "var(--text)" }}>
        <OfflineFallback message="Batch upload unavailable while backend is unplugged." />
      </div>
    );
  }

  // Redirect non-admin users
  if (!isAdmin()) {
    navigate("/");
    return null;
  }

  const handleProductFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.name.endsWith(".csv")) {
      setProductFile(file);
    } else {
      showError("Please select a valid CSV file for products");
      setProductFile(null);
    }
  };

  const handleStockFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.name.endsWith(".csv")) {
      setStockFile(file);
    } else {
      showError("Please select a valid CSV file for stock");
      setStockFile(null);
    }
  };

  const handleProductUpload = async () => {
    if (!productFile) {
      showError("Please select a product CSV file");
      return;
    }

    if (isOffline) {
      showError("Cannot upload while backend is unplugged.");
      return;
    }

    setProductUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", productFile);

      await API.post("/api/batch/upload/products", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      showSuccess("Product file uploaded successfully! The batch job will run at 2 AM.");
      setProductFile(null);
      document.getElementById("productFileInput").value = "";
    } catch (err) {
      showError(err.response?.data?.message || "Failed to upload product file");
    } finally {
      setProductUploading(false);
    }
  };

  const handleStockUpload = async () => {
    if (!stockFile) {
      showError("Please select a stock reconciliation CSV file");
      return;
    }

    if (isOffline) {
      showError("Cannot upload while backend is unplugged.");
      return;
    }

    setStockUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", stockFile);

      await API.post("/api/batch/upload/stock", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      showSuccess("Stock file uploaded successfully! The batch job will run at 2 AM.");
      setStockFile(null);
      document.getElementById("stockFileInput").value = "";
    } catch (err) {
      showError(err.response?.data?.message || "Failed to upload stock file");
    } finally {
      setStockUploading(false);
    }
  };

  return (
    <div className="page-container">
      <div
        style={{
          maxWidth: "520px",
          margin: "24px auto 0",
          padding: "20px 15px",
          borderRadius: "24px",
          background: "var(--surface-muted)",
          border: "1px solid var(--surface-border)",
          boxShadow: "0 22px 48px rgba(15, 23, 42, 0.12)",
        }}
      >
        <h1 style={{ margin: 0, color: "var(--text-h)", fontSize: "2.5rem" }}>
          Batch Upload
        </h1>
        <p style={{ margin: "12px 0 0", color: "var(--muted-text)", fontSize: "0.95rem" }}>
          Upload CSV files for batch processing. Jobs run daily at 2 AM.
        </p>
      </div>

      {StatusUI}

      <div
        style={{
          maxWidth: "1100px",
          margin: "32px auto 0",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "54px",
          padding: "0 15px",
        }}
      >
        {/* Product Upload Section */}
        <div
          style={{
            padding: "24px",
            background: "var(--surface)",
            border: "1px solid var(--surface-border)",
            borderRadius: "16px",
            display: "flex",
            flexDirection: "column",
            minHeight: "200px",
          }}
        >
          <h3 style={{ margin: "0 0 16px", color: "var(--text-h)", fontSize: "1.3rem" }}>
            📦 Product Upload
          </h3>
          <p style={{ margin: "0 0 12px", color: "var(--muted-text)", fontSize: "0.9rem" }}>
            CSV Headers: id, categoryId, name, description, price, quantity, imageUrl
          </p>
          <p style={{ margin: "0 0 12px", color: "var(--muted-text)", fontSize: "0.8rem", fontStyle: "italic" }}>
            💡 Image URLs will be automatically downloaded and stored during batch processing
          </p>

          <div style={{ flex: 1 }} />

          <div style={{ marginBottom: "12px" }}>
            <input
              id="productFileInput"
              type="file"
              accept=".csv"
              onChange={handleProductFileSelect}
              style={{
                display: "block",
                width: "95%",
                padding: "10px",
                border: "1px solid var(--surface-border)",
                borderRadius: "8px",
                backgroundColor: "var(--surface-muted)",
                cursor: "pointer",
              }}
            />
          </div>

          <button
            onClick={handleProductUpload}
            disabled={productUploading || !productFile}
            style={{
              width: "100%",
              padding: "12px",
              background: productUploading ? "var(--surface-muted)" : "var(--button-bg-primary)",
              color: productUploading ? "var(--muted-text)" : "white",
              border: "none",
              borderRadius: "12px",
              cursor: productUploading ? "not-allowed" : "pointer",
              fontWeight: 700,
            }}
          >
            {productUploading ? "Uploading..." : "Upload Products"}
          </button>
        </div>

        {/* Stock Reconciliation Section */}
        <div
          style={{
            padding: "24px",
            background: "var(--surface)",
            border: "1px solid var(--surface-border)",
            borderRadius: "16px",
            display: "flex",
            flexDirection: "column",
            minHeight: "200px",
          }}
        >
          <h3 style={{ margin: "0 0 16px", color: "var(--text-h)", fontSize: "1.3rem" }}>
            📊 Stock Reconciliation
          </h3>
          <p style={{ margin: "0 0 12px", color: "var(--muted-text)", fontSize: "0.9rem" }}>
            CSV Headers: productId, actualStock
          </p>

          <div style={{ flex: 1 }} />

          <div style={{ marginBottom: "12px" }}>
            <input
              id="stockFileInput"
              type="file"
              accept=".csv"
              onChange={handleStockFileSelect}
              style={{
                display: "block",
                width: "95%",
                padding: "10px",
                border: "1px solid var(--surface-border)",
                borderRadius: "8px",
                backgroundColor: "var(--surface-muted)",
                cursor: "pointer",
              }}
            />
          </div>

          <button
            onClick={handleStockUpload}
            disabled={stockUploading || !stockFile}
            style={{
              width: "100%",
              padding: "12px",
              background: stockUploading ? "var(--surface-muted)" : "var(--button-bg-primary)",
              color: stockUploading ? "var(--muted-text)" : "white",
              border: "none",
              borderRadius: "12px",
              cursor: stockUploading ? "not-allowed" : "pointer",
              fontWeight: 700,
            }}
          >
            {stockUploading ? "Uploading..." : "Upload Stock Data"}
          </button>
        </div>
      </div>

      <div
        style={{
          maxWidth: "1000px",
          margin: "34px auto 32px",
          padding: "16px 24px",
          background: "rgba(59, 130, 246, 0.1)",
          border: "1px solid rgba(59, 130, 246, 0.3)",
          borderRadius: "12px",
          color: "var(--text-h)",
          fontSize: "0.9rem",
          textAlign: "left",
        }}
      >
        <strong>ℹ️ Important Notes:</strong>
        <ul style={{ margin: "8px 0", paddingLeft: "20px" }}>
          <li>All batch jobs execute daily at 2:00 AM</li>
          <li>CSV files must have the exact headers specified above</li>
          <li>Validation errors will be logged and reported via email</li>
          <li>For product uploads: Leave id empty for new products, or provide existing id for updates</li>
          <li><strong>Images:</strong> Provide full image URLs in the imageUrl column - they will be automatically downloaded and stored</li>
          <li>Invalid image URLs will be skipped (product still created with placeholder image)</li>
        </ul>
      </div>
    </div>
  );
}

export default BatchUpload;

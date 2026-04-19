import React, { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useOffline } from "../context/OfflineContext";
import OfflineFallback from "../components/OfflineFallback";

const isAbsoluteUrl = (value) =>
  typeof value === "string" && /^(https?:\/\/|data:)/i.test(value);

const getPlaceholderImage = (name) => {
  const label = encodeURIComponent(name || "No Image");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="150"><rect width="300" height="150" fill="%23e2e8f0"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%236b7280" font-family="Arial, sans-serif" font-size="18">${label}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

const normalizeProductImage = (product) => {
  if (isAbsoluteUrl(product?.imageUrl)) {
    return product.imageUrl;
  }

  return getPlaceholderImage(product?.name);
};

function ProductDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const from = location.state?.from || "/products";
  
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { isOffline } = useOffline();

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await API.get("/products");
        const found = (response.data || []).find(
          (item) => String(item.id) === String(id)
        );

        if (!found) {
          setError("Product not found.");
          return;
        }

        setProduct({ ...found, imageUrl: normalizeProductImage(found) });
      } catch (fetchError) {
        console.error("Unable to load product details:", fetchError);
        setError("Unable to load product details.");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div style={{ padding: "40px", textAlign: "center", background: "var(--surface)", color: "var(--text)" }}>
        <h2>Loading product...</h2>
      </div>
    );
  }

  if (isOffline || error) {
    return (
      <OfflineFallback
        message={
          isOffline
            ? "Backend not reachable. Please reconnect and retry."
            : error
        }
        onRetry={() => window.location.reload()}
      />
    );
  }

  const isDeleted = Boolean(product?.deleted);

  return (
    <div className="product-detail-page">
      <button
        onClick={() => navigate(from)}
        className="product-detail-back-link"
        style={{
          background: "#56a6dc",
          border: "2px solid var(--surface-strong)",
          borderRadius: "8px",
          cursor: "pointer",
          color: "white",
          marginTop: "20px",
          padding: "8px 16px",
          fontSize: "1rem",
        }}
      >
        ← Back
      </button>
      <div className="product-detail-container" style={{ marginTop: "20px" }}>
        <img
          className="product-detail-image"
          src={product.imageUrl}
          alt={product.name}
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = getPlaceholderImage(product.name);
          }}
        />
        <div className="product-detail-content">
          <h1>{product.name}</h1>
          <p>{product.description || "No description available."}</p>
          <div className="product-detail-meta">
            <span>
              <strong>Price:</strong> ₹{product.price} |{" "}
            </span>
            <span className={`product-detail-status ${isDeleted ? "deleted" : "available"}`}>
              {isDeleted ? "Coming Soon" : "Available now"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetail;

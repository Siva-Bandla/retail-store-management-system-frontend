import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { fetchProducts, fetchProductsByCategory, getPlaceholderImage } from "../services/productService";
import API from "../services/api";
import OfflineFallback from "./OfflineFallback";
import "../pages/Card.css";
import { useOffline } from "../context/OfflineContext";
import { useAuth } from "../context/AuthContext";
import useStatus from "../hooks/useStatus";
import { isAdminUser } from "../utils/roleUtils";

function Products({ addToCart }) {
  const [products, setProducts] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const { isOffline } = useOffline();
  const { user } = useAuth();
  const isAdmin = isAdminUser(user);
  const navigate = useNavigate();
  const { showSuccess, showError, StatusUI } = useStatus();
  const { categoryId } = useParams();
  const location = useLocation();
  const [loading, setLoading] = useState(true);

  const handleAddToCart = async (product) => {
    if (addToCart) {
      addToCart(product);
      return;
    }

    if (!user) {
      navigate("/login", { state: { from: "/products" } });
      return;
    }

    try {
      await API.post("/carts/add", {
        userId: user.userId,
        productId: product.id,
        quantity: 1,
      });
      showSuccess(`Added ${product.name} to your cart.`);
    } catch (err) {
      console.error("Unable to add product to cart:", err);
      const errorMsg = err.response?.data?.message || err.message || "Unable to add product to cart.";
      showError(`Unable to add product to cart: ${errorMsg}`);
    }
  };

  useEffect(() => {
    const loadProducts = async () => {
      setLoadError("");
      setLoading(true);
      try {
        const fetchedProducts = categoryId
          ? await fetchProductsByCategory(categoryId)
          : await fetchProducts();
        setProducts(fetchedProducts);
      } catch (err) {
        console.error("Product list load failed:", err);
        setLoadError("Unable to load products while the backend is unavailable.");
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, [categoryId]);

  useEffect(() => {
    if (!categoryId) {
      setCategoryName("");
      return;
    }

    const loadCategoryName = async () => {
      try {
        const response = await API.get("/categories");
        const data = response.data || [];
        const category = data.find((item) => String(item.id) === String(categoryId));
        setCategoryName(category?.name || "");
      } catch (err) {
        console.error("Unable to load category name:", err);
        setCategoryName("");
      }
    };

    loadCategoryName();
  }, [categoryId]);

  if (isOffline || loadError) {
    return <OfflineFallback message={loadError || "Products unavailable while backend is unplugged."} />;
  }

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
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) auto",
            gap: "12px 16px",
            alignItems: "start",
          }}
        >
          <div style={{ minWidth: 0, justifySelf: "start" }}>
            <h1 style={{ margin: 0, color: "var(--text-h)", fontSize: "3rem", lineHeight: 1 }}>Products</h1>
            <p style={{ margin: "12px 0 0", color: "var(--muted-text)", fontSize: "1rem", maxWidth: "620px", lineHeight: 1.7 }}>
              {categoryId
                ? `Category: ${categoryName || `#${categoryId}`}`
                : "Browse products from every category."}
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px", justifySelf: "end" }}>
            {isAdmin && (
              <button
                onClick={() => navigate("/admin/products")}
                style={{
                  padding: "10px 18px",
                  background: "var(--button-bg-primary)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "16px",
                  cursor: "pointer",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                }}
              >
                Manage Products
              </button>
            )}
            {categoryId && (
              <div
                style={{
                  marginTop: "10px",
                  padding: "10px 16px",
                  borderRadius: "999px",
                  background: "var(--surface)",
                  color: "var(--text-h)",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  fontSize: "0.88rem",
                  border: "1px solid var(--surface-border)",
                }}
              >
                {categoryName || `#${categoryId}`}
              </div>
            )}
          </div>
        </div>
      </div>
      {StatusUI}
      <div className="card-grid" style={{ marginTop: "64px" }}>
        {loading ? (
          <div style={{ textAlign: "center", marginTop: "40px" }}>
            <h3>Loading Products... ⏳</h3>
          </div>
        ) : products.length === 0 ? (
          <h2 style={{ textAlign: "center", color: "var(--text-h)" }}>No Products Available</h2>
        ) : (
          products.map((product) => {
            const { id, name, description, price, imageUrl, deleted } = product;
            const isDeleted = Boolean(deleted);

            return (
              <div
                className="card card-product"
                style={{
                  padding: 0,
                  overflow: "hidden",
                  backgroundColor: isDeleted ? "var(--surface-muted)" : "var(--surface)",
                  border: "1px solid var(--surface-border)",
                  display: "flex",
                  flexDirection: "column",
                }}
                key={id}
              >
                <Link
                  to={`/product/${id}`}
                  state={{ from: location.pathname }}
                  style={{
                    textDecoration: "none",
                    color: "inherit",
                    display: "flex",
                    flexDirection: "column",
                    minHeight: "100%",
                  }}
                >
                  <img
                    src={imageUrl}
                    alt={name}
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = getPlaceholderImage(name);
                    }}
                    style={{
                      width: "100%",
                      height: "150px",
                      objectFit: "cover",
                      padding: "5px",
                      borderRadius: "10px 10px 0 0",
                      backgroundColor: "var(--surface-muted)",
                    }}
                  />
                  <div className="card-body" style={{ padding: "12px", flexGrow: 1, display: "flex", flexDirection: "column", gap: "12px" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px", flexGrow: 1, minHeight: "120px" }}>
                      <h5 style={{ margin: "0", fontSize: "1.2rem", color: "var(--text-h)" }}>{name}</h5>
                      <p
                        style={{
                          margin: "0",
                          fontSize: "0.95rem",
                          color: "var(--muted-text)",
                          minHeight: "55px",
                          maxHeight: "60px",
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {description || "No description available."}
                      </p>
                    </div>
                    <hr style={{ margin: "4px 0", borderColor: "var(--surface-border)" }} />
                    <h5 style={{ margin: "0", fontWeight: "600", fontSize: "1.1rem", color: "var(--link)" }}>
                      ₹{price}
                    </h5>
                    <button
                      className="btn-hover color-9"
                      style={{
                        marginTop: "auto",
                        alignSelf: "center",
                        width: "90%",
                        padding: "10px 14px",
                        background: isDeleted ? "#d1d5db" : "var(--button-bg-primary)",
                        color: isDeleted ? "#111827" : "white",
                        border: "none",
                        borderRadius: "12px",
                        fontSize: "0.9rem",
                        cursor: "pointer",
                        boxShadow: isDeleted ? "none" : "0 6px 14px rgba(37, 99, 235, 0.14)",
                      }}
                      type="button"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        if (isDeleted) {
                          setFeedback("This product is coming soon!");
                          setTimeout(() => setFeedback(""), 3000);
                        } else {
                          handleAddToCart(product);
                        }
                      }}
                    >
                      {isDeleted ? "Coming Soon" : "Add to Cart"}
                    </button>
                  </div>
                </Link>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default Products;

import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { fetchProducts, getPlaceholderImage } from "../services/productService";
import OfflineFallback from "../components/OfflineFallback";
import "./Card.css";
import { useOffline } from "../context/OfflineContext";
import { useAuth } from "../context/AuthContext";

function CartPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cart, setCart] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [displayItems, setDisplayItems] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [removingItemId, setRemovingItemId] = useState(null);
  const { isOffline } = useOffline();
  const [loading, setLoading] = useState(true);

  const Header = (
    <div className="page-header">
      <h1>My Cart 🛒</h1>
    </div>
  );


  const normalizeCartResponse = (data) => {
    if (!data) return { cartItems: [] };

    const normalized = { ...data };
    const lowerKeys = Object.keys(data).reduce((acc, key) => {
      acc[key.toLowerCase()] = data[key];
      return acc;
    }, {});

    if (lowerKeys.updatedat != null && normalized.updatedAt == null) {
      normalized.updatedAt = lowerKeys.updatedat;
    }
    if (lowerKeys.updated_at != null && normalized.updatedAt == null) {
      normalized.updatedAt = lowerKeys.updated_at;
    }
    if (lowerKeys.createdat != null && normalized.createdAt == null) {
      normalized.createdAt = lowerKeys.createdat;
    }
    if (lowerKeys.created_at != null && normalized.createdAt == null) {
      normalized.createdAt = lowerKeys.created_at;
    }
    if (lowerKeys.totalprice != null && normalized.totalPrice == null) {
      normalized.totalPrice = lowerKeys.totalprice;
    }
    if (lowerKeys.total_price != null && normalized.totalPrice == null) {
      normalized.totalPrice = lowerKeys.total_price;
    }
    if (lowerKeys.cartid != null && normalized.cartId == null) {
      normalized.cartId = lowerKeys.cartid;
    }
    if (lowerKeys.cart_id != null && normalized.cartId == null) {
      normalized.cartId = lowerKeys.cart_id;
    }

    if (Array.isArray(data)) {
      return { cartItems: data };
    }
    if (Array.isArray(data.cartItems)) {
      return { ...normalized, cartItems: data.cartItems };
    }
    if (Array.isArray(data.items)) {
      return { ...normalized, cartItems: data.items };
    }

    return { ...normalized, cartItems: normalized.cartItems || [] };
  };

  const fetchCart = useCallback(async () => {
    setLoadError("");
    setLoading(true);
    try {
      const [cartResponse, products] = await Promise.all([
        API.get(`/carts/user/${user?.userId}`),
        fetchProducts(),
      ]);

      const normalized = normalizeCartResponse(cartResponse.data);
      const productsById = products.reduce((acc, product) => {
        acc[product.id] = product;
        return acc;
      }, {});

      const mappedItems = (normalized.cartItems || []).map((item) => {
        const product = productsById[item.productId];
        return {
          ...item,
          cartItemId: item.id || item.cartItemId,
          productName: item.productName || product?.name || `Product ${item.productId}`,
          price: item.price != null ? item.price : product?.price || 0,
          imageUrl: product?.imageUrl || getPlaceholderImage(item.productName || `Product ${item.productId}`),
          description: product?.description || "No description available.",
        };
      });

      setCart(normalized);
      setCartItems(normalized.cartItems || []);
      setDisplayItems(mappedItems);
    } catch (err) {
      console.error("Cart load failed:", err);
      setLoadError("Unable to load cart items while the backend is unplugged.");
      setCart(null);
      setCartItems([]);
      setDisplayItems([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user?.userId) {
      fetchCart();
    }
  }, [user, fetchCart]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchCart();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleRemoveItem = async (itemId) => {
    if (!itemId) return;
    setRemovingItemId(itemId);
    try {
      await API.delete(`/carts/item/${itemId}`);
      await fetchCart();
    } catch (err) {
      console.error("Remove cart item failed:", err);
      setLoadError("Unable to remove cart item right now.");
    } finally {
      setRemovingItemId(null);
    }
  };

  const handleClearCart = async () => {
    const clearId = cart?.cartId || cart?.id;
    if (!clearId) return;

    setIsClearing(true);
    try {
      await API.delete(`/carts/clear/${clearId}`);
      await fetchCart();
    } catch (err) {
      console.error("Clear cart failed:", err);
      setLoadError("Unable to clear the cart right now.");
    } finally {
      setIsClearing(false);
    }
  };

  const handleCheckout = async () => {
    try {
      setLoadError("");
      setIsCheckingOut(true);

      if (!user?.userId) {
        navigate("/login", { state: { from: "/cart" } });
        return;
      }

      const res = await API.post(`/orders/checkout/${user.userId}`);
      const orderData = res?.data || {};
      const createdOrderId = orderData.orderId || orderData.id || orderData.orderID || orderData.order_id || null;
      const amount = orderData.totalAmount || orderData.totalPrice || orderData.amount || cart?.totalPrice || 0;

      if (!createdOrderId) {
        console.error("Checkout created order without order ID:", orderData);
        setLoadError("Checkout succeeded but order ID was not returned. Please refresh or contact support.");
        return;
      }

      // Optional: clear cart UI immediately
      setCartItems([]);
      setDisplayItems([]);

      navigate("/orders", {
        state: { createdOrderId, amount },
      });
    } catch (err) {
      console.error("Checkout failed:", err);
      setLoadError("Checkout failed. Please try again.");
    } finally {
      setIsCheckingOut(false);
    }
  };

  const goToProducts = () => {
    navigate("/products");
  };

  if (loading) {
    return (
      <div className="page-container" style={{ background: "var(--surface)", color: "var(--text)" }}>
        {Header}
        <div style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "200px"
        }}>
          <h3>Loading Cart... ⏳</h3>
        </div>
      </div>
    );
  }

  if (isOffline || loadError) {
    return (
      <div className="page-container" style={{ background: "var(--surface)", color: "var(--text)" }}>
        {Header}
        <OfflineFallback message={loadError || "Cart unavailable while backend is unplugged."} />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="page-container" style={{ textAlign: "center", background: "var(--surface)", color: "var(--text)" }}>
        {Header}
        <h2 style={{ color: "var(--text-h)", marginTop: "50px", marginBottom: "50px" }}>Cart is empty</h2>
        <button
          onClick={goToProducts}
          style={{
            marginTop: "20px",
            padding: "12px 30px",
            background: "var(--button-bg-primary)",
            color: "white",
            border: "none",
            borderRadius: "30px",
            fontSize: "1rem",
            cursor: "pointer",
          }}
        >
          Add Items To Cart
        </button>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          style={{
            marginTop: "12px",
            marginLeft: "10px",
            padding: "12px 30px",
            background: isRefreshing ? "var(--button-bg-muted)" : "var(--button-bg-primary)",
            color: "white",
            border: "none",
            borderRadius: "30px",
            fontSize: "1rem",
            cursor: isRefreshing ? "not-allowed" : "pointer",
          }}
        >
          {isRefreshing ? "Refreshing..." : "Refresh cart"}
        </button>
      </div>
    );
  }

  const createdAtText = cart?.createdAt ? new Date(cart.createdAt).toLocaleString() : "";
  const updatedAtText = cart?.updatedAt ? new Date(cart.updatedAt).toLocaleString() : "";

  return (
    <div className="page-container" style={{ background: "var(--surface)", color: "var(--text)" }}>
      {Header}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          style={{
            padding: "12px 24px",
            background: isRefreshing ? "var(--button-bg-muted)" : "var(--button-bg-primary)",
            color: "white",
            border: "none",
            borderRadius: "999px",
            fontSize: "0.95rem",
            cursor: isRefreshing ? "not-allowed" : "pointer",
          }}
        >
          {isRefreshing ? "Refreshing..." : "Refresh cart"}
        </button>
      </div>

      {cart && cartItems.length > 0 && (
        <div
          style={{
            maxWidth: "620px",
            margin: "0 auto 24px",
            padding: "20px",
            borderRadius: "16px",
            background: "var(--surface-muted)",
            border: "1px solid var(--surface-border)",
          }}
        >
          <h3 style={{ margin: "0 0 10px", fontSize: "1.1rem", color: "var(--text-h)" }}>Cart summary</h3>
          <p style={{ margin: "0 0 10px", color: "var(--text)", fontWeight: 700 }}>
            {cartItems.length} item{cartItems.length !== 1 ? "s" : ""} · Total: ₹{cart.totalPrice != null ? cart.totalPrice : 0}
          </p>
          <p style={{ margin: 0, color: "var(--muted-text)" }}>
            Created: {createdAtText}
            {updatedAtText ? ` | Updated: ${updatedAtText}` : ""}
          </p>
          <button
            onClick={handleClearCart}
            disabled={isClearing}
            style={{
              marginTop: "16px",
              padding: "10px 18px",
              background: isClearing ? "var(--button-bg-muted)" : "var(--danger-bg)",
              color: "white",
              border: "none",
              borderRadius: "999px",
              fontSize: "0.95rem",
              cursor: isClearing ? "not-allowed" : "pointer",
            }}
          >
            {isClearing ? "Clearing cart..." : "Clear cart"}
          </button>
          <button
            onClick={handleCheckout}
            disabled={isCheckingOut}
            style={{
              marginTop: "10px",
              marginLeft: "10px",
              padding: "10px 18px",
              background: isCheckingOut ? "var(--button-bg-muted)" : "var(--button-bg-primary)",
              color: "white",
              border: "none",
              borderRadius: "999px",
              fontSize: "0.95rem",
              cursor: isCheckingOut ? "not-allowed" : "pointer",
            }}
          >
            {isCheckingOut ? "Processing..." : "Checkout"}
          </button>
        </div>
      )}

      <div className="card-grid">
        {displayItems.map((item, index) => {
          const quantity = item.quantity || 1;
          const price = item.price || 0;
          const lineTotal = price * quantity;
          const itemKey = item.id || item.cartItemId;

          return (
            <div
              key={`${item.productId || item.id}-${index}`}
              className="card"
              style={{
                padding: 0,
                overflow: "hidden",
                border: "1px solid var(--surface-border)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <img
                src={item.imageUrl}
                alt={item.productName || item.name || `Product ${item.productId || item.id}`}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = getPlaceholderImage(item.productName || `Product ${item.productId || item.id}`);
                }}
                style={{
                  width: "100%",
                  height: "150px",
                  objectFit: "cover",
                  backgroundColor: "var(--surface-muted)",
                }}
              />
              <div style={{ padding: "20px", flexGrow: 1, display: "flex", flexDirection: "column", gap: "12px" }}>
                <h2 style={{ margin: 0, fontSize: "1.2rem", color: "var(--text-h)" }}>
                  {item.productName || item.name || `Product ${item.productId || item.id}`}
                </h2>
                <p style={{ margin: 0, color: "var(--muted-text)", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {item.description || "No description available."}
                </p>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", flexWrap: "wrap", marginTop: "auto" }}>
                  <span style={{ fontWeight: 700, color: "var(--link)" }}>₹{price}</span>
                  <span style={{ color: "var(--muted-text)" }}>Qty: {quantity}</span>
                  <span
                    style={{
                      borderRadius: "999px",
                      background: "var(--surface-strong)",
                      color: "var(--link)",
                      padding: "6px 12px",
                      fontSize: "0.9rem",
                      fontWeight: 700,
                    }}
                  >
                    ₹{lineTotal}
                  </span>
                </div>
                <button
                  onClick={() => handleRemoveItem(itemKey || item.productId)}
                  disabled={!itemKey || removingItemId === itemKey}
                  style={{
                    marginTop: "auto",
                    width: "90%",
                    padding: "10px 14px",
                    background: "var(--danger-bg)",
                    color: "white",
                    border: "none",
                    borderRadius: "12px",
                    fontSize: "0.95rem",
                    cursor: !itemKey ? "not-allowed" : "pointer",
                  }}
                >
                  {removingItemId === itemKey ? "Removing..." : "Remove from Cart"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ textAlign: "center", marginTop: "30px", marginBottom: "20px" }}>
        <button
          onClick={goToProducts}
          style={{
            padding: "14px 28px",
            background: "var(--button-bg-primary)",
            color: "white",
            border: "none",
            borderRadius: "14px",
            fontSize: "1rem",
            cursor: "pointer",
            boxShadow: "0 10px 20px rgba(37, 99, 235, 0.18)",
          }}
        >
          Add more products
        </button>
      </div>
    </div>
  );
}

export default CartPage;

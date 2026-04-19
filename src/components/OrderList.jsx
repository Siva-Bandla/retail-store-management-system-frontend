import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useOffline } from "../context/OfflineContext";
import OfflineFallback from "../components/OfflineFallback";
import "../pages/Card.css";

function OrderList() {
    const { user } = useAuth();
    const { isOffline } = useOffline();
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loadError, setLoadError] = useState("");
    const [loading, setLoading] = useState(true);

    const [confirm, setConfirm] = useState({
        open: false,
        type: null,
        order: null,
    });

    useEffect(() => {
        const fetchOrders = async () => {
            setLoadError("");
            setLoading(true);
            try {
                if (!user?.userId) return;
                const res = await API.get(`/orders/user/${user.userId}`);
                setOrders(res.data || []);
            } catch (err) {
                console.error(err);
                setLoadError("Unable to load orders while backend is unavailable.");
                setOrders([]);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [user]);

    const paymentIcons = {
        upi: "📱",
        card: "💳",
        wallet: "👛",
        net_banking: "🏦",
    };

    const getStatusMeta = (status, paymentMethod) => {
        const normalizedMethod = paymentMethod
            ? paymentMethod.toString().toLowerCase().trim()
            : null;
        switch (status?.toLowerCase()) {
            case "created":
                return { icon: "⏳", className: "created" };
            case "paid":
                return { icon: paymentIcons[normalizedMethod] || "💰", className: "paid" };
            case "shipped":
                return { icon: "🚚", className: "shipped" };
            case "delivered":
                return { icon: "✔", className: "delivered" };
            case "cancelled":
                return { icon: "❌", className: "cancelled" };
            default:
                return { icon: "📦", className: "default" };
        }
    };

    const openConfirm = (type, order) => {
        setConfirm({ open: true, type, order });
    };

    const closeConfirm = () => {
        setConfirm({ open: false, type: null, order: null });
    };

    const handlePay = (order) => {
        const amount = order.totalAmount ?? order.amount ?? order.items?.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 0), 0);
        navigate(`/payment?orderId=${order.orderId}&amount=${amount}`, {
            state: { orderId: order.orderId, amount },
        });
    };

    const handleConfirmAction = async () => {
        const { type, order } = confirm;
        if (!order) return;

        if (isOffline) {
            alert("Cannot perform actions while backend is unplugged.");
            return;
        }

        try {
            if (type === "reorder") {
                const requestBody = {
                    userId: user.userId,
                    items: order.items.map((i) => ({
                        productId: i.productId,
                        quantity: i.quantity,
                    })),
                };

                const res = await API.post("/orders", requestBody);
                setOrders((prev) => [res.data, ...prev]);
            }

            if (type === "cancel") {
                const res = await API.delete(`/orders/${order.orderId}/cancel`);

                setOrders((prev) =>
                    prev.map((o) => (o.orderId === order.orderId ? res.data : o))
                );
            }
        } catch (err) {
            console.error(err);
            alert("Action failed. Please try again when the backend is available.");
        }

        closeConfirm();
    };

    if (isOffline || loadError) {
        return <OfflineFallback message={loadError || "Orders unavailable while backend is unplugged."} />;
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <h1>My Orders</h1>
            </div>

            <div className="card-grid">
                {loading ? (
                    <div
                        style={{
                            gridColumn: "1 / -1",
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            marginTop: "40px",
                            textAlign: "center",
                            width: "100%",
                        }}
                    >
                        <h3>Loading Orders... ⏳</h3>
                    </div>
                ) : orders.length === 0 ? (
                    <div
                        style={{
                            gridColumn: "1 / -1",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            marginTop: "10px",
                            textAlign: "center",
                            color: "var(--muted-text)",
                        }}
                    >
                        <h3>No orders placed yet 🛍️</h3>
                        <p>Start shopping to see your orders here.</p>

                        <button
                            onClick={() => navigate("/products")}
                            style={{
                                marginTop: "16px",
                                padding: "10px 18px",
                                background: "var(--button-bg-primary)",
                                color: "#fff",
                                border: "none",
                                borderRadius: "8px",
                                cursor: "pointer",
                            }}
                        >
                            Browse Products
                        </button>
                    </div>
                ) :
                    orders.map((order) => {
                        const paymentMethod = order.paymentMethod;

                        const statusMeta = getStatusMeta(order.status, paymentMethod);
                        const isDisabled = ["delivered", "cancelled"].includes(order.status?.toLowerCase());

                        return (
                            <div className="card" key={order.orderId}>
                                <div className="card-header">
                                    <div>
                                        <p className="order-id">Order #{order.orderId}</p>

                                        <span className={`status ${statusMeta.className}`}>
                                            {statusMeta.icon} {order.status}
                                            {/* {order.status?.toLowerCase() === "paid" && paymentMethod && (
                                            <span style={{ marginLeft: "6px", fontSize: "0.85rem", color: "var(--muted-text)" }}>
                                                ({paymentMethod.toUpperCase().replace("_", " ")})
                                            </span>
                                        )} */}
                                        </span>

                                        <p className="order-date">
                                            {new Date(order.createdAt).toLocaleDateString("en-IN")}
                                        </p>
                                    </div>

                                    <div className="card-right">
                                        ₹{order.totalAmount}
                                        <button
                                            className="pay-btn"
                                            disabled={order.status?.toLowerCase() !== "created" || isOffline}
                                            onClick={() => handlePay(order)}
                                        >
                                            Pay
                                        </button>
                                    </div>
                                </div>

                                <div className="card-body">
                                    {order.items.map((item, idx) => (
                                        <div className="card-row" key={idx}>
                                            <div>
                                                <Link
                                                    to={`/product/${item.productId}`}
                                                    state={{ from: "/orders" }}
                                                    style={{
                                                        textDecoration: "none",
                                                        color: "var(--link)",
                                                        fontWeight: "700",
                                                        fontSize: "1rem",
                                                        cursor: "pointer",
                                                        padding: "2px 6px",
                                                        borderRadius: "6px",
                                                        transition: "all 0.2s ease",
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        e.target.style.background = "var(--surface-strong)";
                                                        e.target.style.color = "var(--link)";
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.target.style.background = "transparent";
                                                    }}
                                                >
                                                    {item.productName}
                                                </Link>
                                                <small>₹{item.price} × {item.quantity}</small>
                                            </div>
                                            <div>= ₹{item.price * item.quantity}</div>
                                        </div>
                                    ))}
                                </div>

                                <div className="card-footer">
                                    <button
                                        className="btn-danger"
                                        disabled={isDisabled || isOffline}
                                        onClick={() => openConfirm("cancel", order)}
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        className="btn-primary"
                                        disabled={isOffline}
                                        onClick={() => openConfirm("reorder", order)}
                                    >
                                        Reorder
                                    </button>
                                </div>
                            </div>
                        );
                    })
                }
            </div>

            {confirm.open && (
                <div className="modal-overlay">
                    <div className="modal-box">
                        <h3>
                            {confirm.type === "cancel"
                                ? "Cancel Order?"
                                : "Reorder Items?"}
                        </h3>

                        <p>
                            {confirm.type === "cancel"
                                ? "This will cancel your order."
                                : "This will create a new order with same items."}
                        </p>

                        <div className="modal-actions">
                            <button className="btn-secondary" onClick={closeConfirm}>
                                No
                            </button>
                            <button className="btn-primary" onClick={handleConfirmAction}>
                                Yes
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default OrderList;

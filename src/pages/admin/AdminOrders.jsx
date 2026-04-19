import { useEffect, useState, useRef } from "react";
import API from "../../services/api";
import { useOffline } from "../../context/OfflineContext";
import OfflineFallback from "../../components/OfflineFallback";
import useStatus from "../../hooks/useStatus";

function AdminOrders() {

  const [usersMap, setUsersMap] = useState({});
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const { isOffline } = useOffline();
  const { showSuccess, showError, clearStatus, StatusUI } = useStatus();

  const [statusUpdate, setStatusUpdate] = useState({});
  const hasFetchedRef = useRef(false);

  const normalizeStatus = (status) => {
    if (!status) return "";
    return String(status).trim().toUpperCase();
  };

  const getAllowedStatuses = (currentStatus) => {
    switch (currentStatus) {
      case 'CREATED':
        return ['PAID', 'CANCELLED'];
      case 'PAID':
        return ['SHIPPED', 'CANCELLED'];
      case 'SHIPPED':
        return ['DELIVERED', 'CANCELLED'];
      default:
        return []; // DELIVERED or CANCELLED have no further transitions
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await API.get("/users");

      const map = {};
      res.data.forEach(u => {
        map[u.id] = u.email;
      });

      setUsersMap(map);

    } catch (err) {
      console.error("User fetch failed:", err);
    }
  };

  const fetchOrders = async () => {
    setLoadError("");
    setLoading(true);

    try {
      const res = await API.get("/orders");
      setOrders(res.data || []);
    } catch (err) {
      setOrders([]);
      setLoadError("Unable to load orders while backend is unplugged.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      if (hasFetchedRef.current) return;
      hasFetchedRef.current = true;

      clearStatus();
      await Promise.all([fetchOrders(), fetchUsers()]);
    };

    init();
  }, []);

  useEffect(() => {
    const map = {};
    orders.forEach(o => {
      map[o.orderId] = normalizeStatus(o.status);
    });
    setStatusUpdate(map);
  }, [orders]);

  const updateStatus = async (id, status) => {
    clearStatus();

    try {
      await API.patch(`/orders/${id}/status`, { status });

      showSuccess(`Order #${id} updated to ${status}.`);

      setStatusUpdate((prev) => ({ ...prev, [id]: status }));
      fetchOrders();

    } catch (err) {
      console.error("Unable to update order status:", err);

      const msg =
        err.response?.data?.message || "Unable to update order status.";

      showError(msg);
    }
  };


  if (loading) {
    return (
      <div className="page-container">
        <h1>Manage Orders</h1>
        <h3 style={{marginTop: "50px"}}>Loading orders... ⏳</h3>
      </div>
    );
  }

  if (isOffline || loadError) {
    return (
      <div className="page-container">
        <OfflineFallback message={loadError || "Orders unavailable while backend is unplugged."} />
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1>Manage Orders</h1>
      {StatusUI}

      <div className="card-grid">
        {orders.map((o) => {
          const currentStatus = normalizeStatus(o.status);
          const allowedNext = getAllowedStatuses(currentStatus);
          const selectOptions = [currentStatus, ...allowedNext].filter((v, i, a) => a.indexOf(v) === i); // unique options

          return (
            <div key={o.orderId} className="card">
              <h3>Order #{o.orderId}</h3>
              <p> Customer: {usersMap[o.userId] ?? "Loading..."}</p>
              <p>Status: {o.status}</p>
              <p>Total: ₹{o.totalAmount ?? o.amount ?? 0}</p>
              <div className="form-actions action-row">
                <select
                  className="form-input small-select"
                  value={statusUpdate[o.orderId] ?? currentStatus}
                  onChange={(e) => setStatusUpdate((prev) => ({ ...prev, [o.orderId]: e.target.value }))}
                >
                  {selectOptions.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
                <button className="btn-primary"
                  disabled={(statusUpdate[o.orderId] ?? currentStatus) === currentStatus}
                  onClick={() => updateStatus(o.orderId, statusUpdate[o.orderId] ?? currentStatus)} style={{ whiteSpace: "nowrap" }}
                >
                  Update Status
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default AdminOrders;
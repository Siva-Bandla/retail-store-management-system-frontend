import { useEffect, useState } from "react";
import API from "../../services/api";
import { useOffline } from "../../context/OfflineContext";
import OfflineFallback from "../../components/OfflineFallback";
import useStatus from "../../hooks/useStatus";

function AdminInventory() {

  const [inventory, setInventory] = useState([]);
  const [form, setForm] = useState({ productId: "", stock: "" });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { isOffline } = useOffline();
  const {showSuccess, showError, clearStatus, StatusUI} = useStatus();

  const fetchInventory = async () => {
    setLoadError("");
    setLoading(true);

    try {
      const res = await API.get("/inventories");
      setInventory(res.data || []);
    } catch (err) {
      setInventory([]);
      setLoadError("Unable to load inventory while backend is unplugged.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    clearStatus();
    fetchInventory();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <h1>Manage Inventories</h1>
        <h3 style={{marginTop: "50px"}}>Loading inventory... ⏳</h3>
      </div>
    );
  }

  if (isOffline || loadError) {
    return (
      <div className="page-container">
        <OfflineFallback message={loadError || "Inventories unavailable while backend is unplugged."} />
      </div>
    );
  }

  const handleEdit = (item) => {
    clearStatus();

    setForm({
      productId: item.productId ?? "",
      stock: item.stock ?? "",
    });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async (id, productId) => {
    try {
      await API.delete(`/inventories/${id}`);

      showSuccess(`Inventory for Product #${productId} inactivated.`);

      fetchInventory();

    } catch (err) {
      console.error("Unable to inactivated inventory:", err);


      const msg = err.response?.data?.message || "Unable to inactivated inventory.";

      showError(msg);
    }
  };

  const handleCancel = () => {
    clearStatus();

    setEditingId(null);
    setShowForm(false);
    setForm({ productId: "", stock: "" });
  };

  const handleSubmit = async () => {
    try {
      const payload = {
        productId: Number(form.productId),
        stock: Number(form.stock),
      };

      if (editingId) {
        await API.put(`/inventories/${editingId}`, payload);

        showSuccess(`Inventory for Product #${payload.productId} updated.`);
      } else {
        await API.post("/inventories", payload);

        showSuccess(`Inventory for Product #${payload.productId} created.`);
      }

      setForm({ productId: "", stock: "" });
      setEditingId(null);
      setShowForm(false);
      fetchInventory();

    } catch (err) {
      console.error("Unable to save inventory:", err);

      const msg = err.response?.data?.message || "Unable to save inventory.";

      showError(msg);
    }
  };

  return (
    <div className="page-container">
      <h1>Manage Inventories</h1>
      {StatusUI}

      {!showForm && (
        <div className="form-actions page-action-wrapper">
          <button
            className="btn-primary page-action-btn"
            style={{ width: "90px" }}
            onClick={() => {
              clearStatus();
              setEditingId(null);
              setForm({ productId: "", stock: "" });
              setShowForm(true);
            }}
          >
            + Add Inventory
          </button>
        </div>
      )}

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ width: "min(95vw, 340px)" }}>
            <div className="admin-form" style={{ background: "transparent", border: "none", boxShadow: "none", padding: 0 }}>
              <h3>{editingId ? "Update Inventory" : "Create Inventory"}</h3>
              <div className="form-grid">
                <input
                  className="form-input"
                  placeholder="Product ID"
                  type="number"
                  value={form.productId}
                  onChange={(e) => setForm({ ...form, productId: e.target.value })}
                />
                <input
                  className="form-input"
                  placeholder="Stock"
                  type="number"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
                <div className="form-actions">
                  <button className="btn-primary btn-small-action" onClick={handleSubmit}>{editingId ? "Update Inventory" : "Add Inventory"}</button>
                  <button className="btn-secondary" onClick={handleCancel}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card-grid">
        {inventory.map((i) => (
          <div key={i.id} className="card admin-action-card">
            <div className="card-body">
              <h3>Product #{i.productId}</h3>
              <p>Stock: {i.stock}</p>
              <p>Status: {i.deleted ? "Inactive" : "Active"}</p>
            </div>
            <div className="card-footer" style={{ marginTop: "8px" }}>
              <button className="btn-primary" onClick={() => handleEdit(i)}>Edit</button>
              <button className="btn-danger" onClick={() => handleDelete(i.id, i.productId)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminInventory;
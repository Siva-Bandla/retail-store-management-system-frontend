import { useEffect, useState } from "react";
import API from "../../services/api";
import { useOffline } from "../../context/OfflineContext";
import OfflineFallback from "../../components/OfflineFallback";
import useStatus from "../../hooks/useStatus";

function AdminCategories() {

  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({ name: "", description: "" });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { isOffline } = useOffline();
  const { showSuccess, showError, clearStatus, StatusUI } = useStatus();

  const fetchCategories = async () => {
    setLoadError("");
    setLoading(true);

    try {
      const res = await API.get("/categories");
      setCategories(res.data || []);
    } catch (err) {
      setCategories([]);
      setLoadError("Unable to load categories while backend is unplugged.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    clearStatus();
    fetchCategories();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <h1>Manage Categories</h1>
        <h3 style={{marginTop: "50px"}}>Loading categories... ⏳</h3>
      </div>
    );
  }

  if (isOffline || loadError) {
    return (
      <div className="page-container">
        <OfflineFallback message={loadError || "Categories unavailable while backend is unplugged."} />
      </div>
    );
  }

  const handleEdit = (category) => {
    clearStatus();

    setForm({
      name: category.name || "",
      description: category.description || "",
    });
    setEditingId(category.id);
    setShowForm(true);
  };

  const handleDelete = async (id, name) => {
    try {
      await API.delete(`/categories/${id}`);

      showSuccess(`Category "${name}" deleted successfully.`);

      fetchCategories();

    } catch (err) {
      console.error("Category delete failed:", err);

      const msg = err.response?.status === 409
        ? `Cannot delete "${name}" — products are still linked.`
        : err.response?.data?.message || "Delete failed.";

      showError(msg);
    }
  };

  const handleCancel = () => {
    clearStatus();

    setEditingId(null);
    setShowForm(false);
    setForm({ name: "", description: "" });
  };

  const handleSubmit = async () => {
    clearStatus();

    try {
      if (editingId) {
        await API.put(`/categories/${editingId}`, form);

        showSuccess(`Category "${form.name}" updated successfully.`);
      } else {
        await API.post("/categories", form);

        showSuccess(`Category "${form.name}" created successfully.`);      
      }

      setForm({ name: "", description: "" });
      setEditingId(null);
      setShowForm(false);
      fetchCategories();

    } catch (err) {
      console.error("Unable to save category:", err);

      const msg =
        err.response?.data?.message || "Unable to save category.";

      showError(msg);
    }
  };

  return (
    <div className="page-container">
      <h1>Manage Categories</h1>
      {StatusUI}

      {!showForm && (
        <div className="form-actions page-action-wrapper">
          <button
            className="btn-primary page-action-btn"
            onClick={() => {
              clearStatus();
              setEditingId(null);
              setForm({ name: "", description: "" });
              setShowForm(true);
            }}
          >
            + Add Category
          </button>
        </div>
      )}

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ width: "min(95vw, 340px)" }}>
            <div className="admin-form" style={{ background: "transparent", border: "none", boxShadow: "none", padding: 0 }}>
              <h3>{editingId ? "Update Category" : "Create Category"}</h3>
              <div className="form-grid">
                <input
                  className="form-input"
                  placeholder="Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <textarea
                  className="form-input"
                  placeholder="Description"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={3}
                />
                <div className="form-actions">
                  <button className="btn-primary btn-small-action" onClick={handleSubmit}>{editingId ? "Update Category" : "Add Category"}</button>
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
        {categories.map((c) => (
          <div key={c.id} className="card admin-action-card">
            <div className="card-body">
              <h3>{c.name}</h3>
              <p>{c.description || "No description provided."}</p>
            </div>
            <div className="card-footer" style={{ marginTop: "8px" }}>
              <button className="btn-primary" onClick={() => handleEdit(c)}>Edit</button>
              <button className="btn-danger" onClick={() => handleDelete(c.id, c.name)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminCategories;
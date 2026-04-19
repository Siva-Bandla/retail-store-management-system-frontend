import { useEffect, useState, useRef } from "react";
import API from "../../services/api";
import { normalizeProductImage, getPlaceholderImage } from "../../services/productService";
import { useOffline } from "../../context/OfflineContext";
import OfflineFallback from "../../components/OfflineFallback";
import useStatus from "../../hooks/useStatus";

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    name: "",
    description: "",
    price: "",
    quantity: "",
    categoryId: "",
    imageFile: null,
    existingImageUrl: "",
    deleted: false,
  });

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { isOffline } = useOffline();
  const { showSuccess, showError, clearStatus, StatusUI } = useStatus();
  const fileInputRef = useRef(null);

  const fetchProducts = async () => {
    setLoadError("");
    setLoading(true);

    try {
      const res = await API.get("/products");
      setProducts((res.data || []).map((product) => ({
        ...product,
        imageUrl: normalizeProductImage(product),
      })));
    } catch (err) {
      setProducts([]);
      setLoadError("Unable to load products while backend is unplugged.");
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await API.get("/categories");
      setCategories(res.data || []);
    } catch (err) {
      console.error("Unable to load category list:", err);
      setCategories([]);
    }
  };

  useEffect(() => {
    clearStatus();
    fetchProducts();
    fetchCategories();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <h1>Manage Products</h1>
        <h3 style={{ marginTop: "50px" }}>Loading products... ⏳</h3>
      </div>
    );
  }

  if (isOffline || loadError) {
    return (
      <div className="page-container">
        <OfflineFallback message={loadError || "Products unavailable while backend is unplugged."} />
      </div>
    );
  }

  const handleEdit = (product) => {
    clearStatus();

    setForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      quantity: product.quantity ?? "",
      categoryId: product.categoryId ?? "",
      imageFile: null,
      existingImageUrl: product.imageUrl || "",
      deleted: product.deleted ?? false,
    });
    setEditingId(product.id);
    setShowForm(true);
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDelete = async (id, name) => {
    try {
      await API.delete(`/products/${id}`);

      showSuccess(`Product "${name}" deleted successfully.`);

      fetchProducts();
    } catch (err) {
      console.error("Unable to delete product:", err);

      const msg =
        err.response?.status === 409
          ? `Cannot delete "${name}" — it is in use.`
          : err.response?.data?.message || "Delete failed.";

      showError(msg);
    }

  };

  const handleCancel = () => {
    clearStatus();

    setEditingId(null);
    setShowForm(false);
    setForm({ name: "", description: "", price: "", quantity: "", categoryId: "", imageFile: null, existingImageUrl: "" });
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleImageUpload = async (productId, file) => {
    clearStatus();

    try {
      const formData = new FormData();
      formData.append("file", file);

      await API.post(`/products/${productId}/image`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      showSuccess("Image uploaded successfully.");
      fetchProducts();
    } catch (err) {
      console.error("Unable to upload image:", err);
      showError("Failed to upload image.");
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setForm({ ...form, imageFile: file });
  };

  const handleSubmit = async () => {
    clearStatus();

    try {
      const payload = {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        quantity: Number(form.quantity),
        categoryId: Number(form.categoryId),
        deleted: form.deleted,
      };

      let productResponse;
      let productId;

      // STEP 1: Create or Update product
      if (editingId) {
        productResponse = await API.put(`/products/${editingId}`, payload);
        showSuccess(`Product "${payload.name}" updated successfully.`);
      } else {
        productResponse = await API.post("/products", payload);
        showSuccess(`Product "${payload.name}" created successfully.`);
      }

      // STEP 2: Upload image ONLY if selected
      if (form.imageFile) {
        const formData = new FormData();
        formData.append("file", form.imageFile);

        await API.post(`/products/${productResponse.data.id}/image`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        showSuccess(`Image uploaded for "${payload.name}".`);

      } else {
        showSuccess(`Product "${payload.name}" ${editingId ? "updated" : "created"} successfully.`);
        console.log("Editing id:", editingId);
      }

      // STEP 3: Reset form
      setForm({ name: "", description: "", price: "", quantity: "", categoryId: "", imageFile: null, existingImageUrl: "", deleted: false, });
      setEditingId(null);
      setShowForm(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      fetchProducts();

    } catch (err) {
      console.error("Unable to save product:", err);

      const msg =
        err.response?.data?.message || "Unable to save product.";

      showError(msg);
    }

  };

  return (
    <div className="page-container">
      <h1>Manage Products</h1>
      {StatusUI}

      {!showForm && (
        <div className="form-actions page-action-wrapper">
          <button
            className="btn-primary page-action-btn"
            style={{ width: "90px" }}
            onClick={() => {
              clearStatus();
              setEditingId(null);
              setForm({ name: "", description: "", price: "", quantity: "", categoryId: "", imageFile: null, existingImageUrl: "" });
              if (fileInputRef.current) {
                fileInputRef.current.value = "";
              }
              setShowForm(true);
            }}
          >
            + Add Product
          </button>
        </div>
      )}

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-box"
            style={{
              width: "min(95vw, 480px)",
              maxHeight: "90vh",     
              overflowY: "auto",     
            }}
          >
            <div className="admin-form" style={{ background: "transparent", border: "none", boxShadow: "none", padding: 0 }}>
              <h3>{editingId ? "Edit Product" : "Create Product"}</h3>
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
                  style={{ resize: "vertical" }}
                />
                <input
                  className="form-input"
                  placeholder="Price"
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
                <input
                  className="form-input"
                  placeholder="Quantity"
                  type="number"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                />
                <select
                  className="form-input"
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                >
                  <option value="" disabled>Choose Category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <div
                  className="form-input"
                  style={{ display: "flex", alignItems: "center", gap: "10px" }}
                >
                  <input
                    type="checkbox"
                    checked={!form.deleted}
                    onChange={(e) =>
                      setForm({ ...form, deleted: !e.target.checked })
                    }
                  />
                  <label>
                    {form.deleted ? "Unavailable" : "Available"}
                  </label>
                </div>
                <div className="form-input file-input-container" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
                  <label htmlFor="product-image">Product Image (optional)</label>
                  <input
                    id="product-image"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    ref={fileInputRef}
                    className="form-input"
                  />
                  {form.imageFile && (
                    <small style={{ color: "var(--muted-text)", marginTop: "4px", display: "block" }}>
                      Selected: {form.imageFile.name}
                    </small>
                  )}
                  {!form.imageFile && form.existingImageUrl && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px", width: "100%" }}>
                      <span style={{ color: "var(--muted-text)", fontSize: "0.85rem" }}>Existing image</span>
                      <img
                        src={form.existingImageUrl}
                        alt="Existing product"
                        style={{ maxWidth: "100%", maxHeight: "120px", objectFit: "cover", borderRadius: "12px", border: "1px solid var(--surface-border)" }}
                      />
                    </div>
                  )}
                </div>
                <div className="form-actions">
                  <button className="btn-primary btn-small-action" onClick={handleSubmit}>{editingId ? "Update Product" : "Add Product"}</button>
                  <button className="btn-secondary" onClick={handleCancel}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isOffline && (
        <OfflineFallback message="Cannot manage products while backend is offline." />
      )}

      <div className="card-grid">
        {products.map((product) => (
          <div key={product.id} className="card admin-action-card" style={{ display: "flex", flexDirection: "column", minHeight: "400px" }}>
            <div className="card-body" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flexGrow: 1 }}>
              <div>
                {product.imageUrl && (
                  <div style={{ marginBottom: "12px", textAlign: "center" }}>
                    <img
                      src={encodeURI(product.imageUrl)}
                      alt={product.name}
                      onError={(e) => {
                        e.target.src = getPlaceholderImage(product.name);
                      }}
                      style={{
                        maxWidth: "100%",
                        maxHeight: "150px",
                        objectFit: "cover",
                        borderRadius: "4px",
                        border: "1px solid var(--border-color)"
                      }}
                    />
                  </div>
                )}
                <h3>{product.name}</h3>
                <p>{product.description || "No description."}</p>
              </div>
              <div style={{ marginTop: "16px" }}>
                <p style={{ margin: "0 0 6px" }}>Price: ₹{product.price}</p>
                <p style={{ margin: "0 0 6px" }}>Qty: {product.quantity}</p>
                <p style={{ margin: 0 }}>Category: {product.categoryId}</p>
                <p style={{ margin: "8px 0 0", opacity: 0.75 }}>Status: {product.deleted ? "Unavailable" : "Available"}</p>
              </div>
            </div>
            <div className="card-footer" style={{ marginTop: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", width: "100%", gap: "10px" }}>
                <button className="btn-primary" onClick={() => handleEdit(product)}>Edit</button>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      handleImageUpload(product.id, file);
                    }
                    // Reset input
                    e.target.value = "";
                  }}
                  style={{ display: "none" }}
                  id={`image-upload-${product.id}`}
                />
                <label
                  htmlFor={`image-upload-${product.id}`}
                  className="btn-secondary"
                  style={{
                    cursor: "pointer",
                    margin: "0 auto",
                    padding: "4px 6px",
                    borderRadius: "20px",
                    border: "none",
                    backgroundColor: "var(--surface-strong)",
                    color: "var(--text)",
                    fontSize: "14px",
                    fontWeight: "500",
                    textAlign: "center",
                    transition: "all 0.2s ease",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    minWidth: "108px",
                    whiteSpace: "nowrap"
                  }}
                >
                  {product.imageUrl ? "Update Image" : "Add Image"}
                </label>
                <button className="btn-danger" onClick={() => handleDelete(product.id, product.name)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminProducts;
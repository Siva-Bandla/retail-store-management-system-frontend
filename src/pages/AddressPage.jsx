import { useEffect, useState } from "react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import OfflineFallback from "../components/OfflineFallback";
import { useOffline } from "../context/OfflineContext";
import { parseApiError } from "../utils/parseApiError";
import "../pages/Card.css";

function Address() {
  const { user } = useAuth();

  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState({
    street: "",
    city: "",
    state: "",
    pincode: "",
    type: "home"
  });

  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { isOffline } = useOffline();
  const [fieldErrors, setFieldErrors] = useState({});

  const typeIcons = {
    home: "🏠",
    office: "🏢",
    billing: "💳",
    shipping: "🚚",
    other: "📍"
  };

  const normalizeType = (type) => {
    if (!type) return "home";
    return type.toString().toLowerCase();
  };

  const validateForm = () => {
    const errors = {};

    if (!form.street.trim()) {
      errors.street = "Street is required";
    }

    if (!form.city.trim()) {
      errors.city = "City is required";
    }

    if (!form.state.trim()) {
      errors.state = "State is required";
    }

    if (!form.pincode.trim()) {
      errors.pincode = "Pincode is required";
    } else if (!/^[0-9]{5,10}$/.test(form.pincode.trim())) {
      errors.pincode = "Pincode must be 5 to 10 digits";
    }

    if (!form.type) {
      errors.type = "Address type is required";
    }

    return errors;
  };

  /* CSS */
  const modalOverlayStyle = {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000
  };

  const modalBoxStyle = {
    background: "var(--surface)",
    padding: "20px",
    borderRadius: "12px",
    width: "280px",
    display: "flex",
    flexDirection: "column",
    gap: "10px"
  };

  const inputStyle = {
    width: "95%",
    padding: "8px 10px",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    fontSize: "0.9rem",
    background: "var(--input-bg, #f9fbff)",
    color: "var(--text)"
  };

  const modalActionsStyle = {
    display: "flex",
    justifyContent: "space-between",
    gap: "10px",
    marginTop: "10px"
  };

  const primaryBtnStyle = {
    textAlign: "center",
    padding: "6px 12px",
    fontSize: "0.85rem",
    borderRadius: "6px",
    border: "none",
    background: "var(--button-bg-primary)",
    color: "white",
    cursor: "pointer"
  };

  const cancelBtnStyle = {
    padding: "6px 12px",
    fontSize: "0.85rem",
    borderRadius: "6px",
    border: "none",
    background: "var(--surface-strong)",
    color: "var(--text)",
    cursor: "pointer"
  };

  const successTextStyle = {
    color: "#2e7d32",
    fontSize: "14px",
    textAlign: "center",
    margin: "0"
  };

  const errorTextStyle = {
    color: "red",
    fontSize: "13px",
    textAlign: "left",
    marginTop: "-10px",
    marginBottom: "10px"
  };


  const fetchAddresses = async () => {
    try {
      setLoadError("");
      setLoading(true);

      if (!user?.userId) return;

      const res = await API.get(`/users/${user.userId}/addresses`);
      setAddresses(res.data.map((addr) => ({ ...addr, type: normalizeType(addr.type) })));

    } catch (err) {
      console.error("Address load failed:", err);
      setLoadError("Unable to load addresses while backend is unplugged.");
      setAddresses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.userId) fetchAddresses();
  }, [user]);

  useEffect(() => {
    if (showForm) {
      setMessage("");
      setError("");
    }
  }, [showForm]);

  const handleChange = (e) => {
    const { name, value } = e.target;

  setForm({ ...form, [name]: value });

  // clear error for that field when user types
  setFieldErrors((prev) => ({
    ...prev,
    [name]: ""
  }));
  };

  const resetForm = () => {
    setForm({
      street: "",
      city: "",
      state: "",
      pincode: "",
      type: "home"
    });
    setEditingId(null);
  };

  const handleSubmit = async () => {
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setError("");
      return false;
    }

    try {
      setError("");
      setMessage("");

      if (!user?.userId) {
        setError("User not loaded. Please login again.");
        return false;
      }

      const payload = {
        street: form.street.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        type: normalizeType(form.type).toUpperCase()
      };

      if (editingId) {
        await API.put(`/users/addresses/${editingId}`, payload);
        setMessage("Address updated");
      } else {
        await API.post(`/users/${user.userId}/addresses`, payload);
        setMessage("Address added");
      }

      fetchAddresses();
      return true;

    } catch (err) {
      const fieldErrors = parseApiError(err);

      if (fieldErrors.general) {
        setError(fieldErrors.general);
        delete fieldErrors.general;
      }

      setFieldErrors(fieldErrors);
      return false;
    }
  };

  const handleEdit = (addr) => {
    setMessage("");
    setError("");
    setFieldErrors({});

    setForm({
      street: addr.street,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      type: normalizeType(addr.type)
    });
    setEditingId(addr.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    try {
      await API.delete(`/users/addresses/${id}`);
      fetchAddresses();
    } catch {
      setError("Delete failed");
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>Address Details</h1>
        </div>

        <div style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "200px"
        }}>
          <h3>Loading Addresses... ⏳</h3>
        </div>
      </div>
    );
  }

  if (isOffline || loadError) {
    return (
      <div className="page-container">
        <OfflineFallback
          message={loadError || "Address service unavailable while backend is unplugged."}
        />
      </div>
    );
  }

  const addAddressButtonStyle = {
    padding: "12px 20px",
    fontSize: "1rem",
    borderRadius: "22px",
    minWidth: "170px",
    fontWeight: "600"
  };

  const addAddressButton = (
    <button
      onClick={() => {
        resetForm();
        setMessage("");
        setError("");
        setFieldErrors({});
        setShowForm(true);
      }}
      className="btn-primary"
      style={addAddressButtonStyle}
    >
      + Add Address
    </button>
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Address Details</h1>
      </div>

      {/* ADDRESS LIST */}
      <div className="card-grid">
        {addresses.length === 0 ? (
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
              fontSize: "1.25rem",
              fontWeight: "500"
            }}
          >
            <p>No addresses found</p>

            <div style={{ marginTop: "50px" }}>
              {addAddressButton}
            </div>
          </div>
        ) : (
          <>
            <div style={{ gridColumn: "1 / -1", marginTop: "20px", marginBottom: "10px" }}>
              {addAddressButton}
            </div>

            {addresses.map((addr) => (
              <div key={addr.id} className="card">

                {/* HEADER */}
                <div className="card-header">
                  <span className="status created">
                    {typeIcons[addr.type]} {addr.type.toUpperCase()}
                  </span>

                  <div className="card-right">
                    <button onClick={() => handleEdit(addr)} className="icon-btn edit">
                      🖉
                    </button>
                    <button onClick={() => handleDelete(addr.id)} className="icon-btn delete">
                      🗑
                    </button>
                  </div>
                </div>

                {/* BODY */}
                <div className="card-body">
                  <div className="card-row">
                    <div>
                      <p className="street">{addr.street}</p>
                      <p className="location">{addr.city}, {addr.state}</p>
                      <p className="pincode">PIN: {addr.pincode}</p>
                    </div>
                  </div>
                </div>

              </div>
            ))}
          </>
        )}
      </div>

      {showForm && (
        <div style={modalOverlayStyle}>
          <div style={modalBoxStyle}>

            <h3 style={{ textAlign: "center", marginBottom: "20px" }}>{editingId ? "Edit Address" : "Add Address"}</h3>

            {message && <p style={successTextStyle}>{message}</p>}
            {error && <p style={errorTextStyle}>{error}</p>}

            <input name="street" value={form.street} onChange={handleChange} placeholder="Street" style={inputStyle} />
            {fieldErrors.street && <p style={errorTextStyle}>{fieldErrors.street}</p>}
            <input name="city" value={form.city} onChange={handleChange} placeholder="City" style={inputStyle} />
            {fieldErrors.city && <p style={errorTextStyle}>{fieldErrors.city}</p>}
            <input name="state" value={form.state} onChange={handleChange} placeholder="State" style={inputStyle} />
            {fieldErrors.state && <p style={errorTextStyle}>{fieldErrors.state}</p>}
            <input name="pincode" value={form.pincode} onChange={handleChange} placeholder="Pincode" style={inputStyle} />
            {fieldErrors.pincode && <p style={errorTextStyle}>{fieldErrors.pincode}</p>}

            <select name="type" value={form.type} onChange={handleChange} style={inputStyle}>
              <option value="home">Home</option>
              <option value="office">Office</option>
              <option value="billing">Billing</option>
              <option value="shipping">Shipping</option>
              <option value="other">Other</option>
            </select>
            {fieldErrors.type && <p style={errorTextStyle}>{fieldErrors.type}</p>}

            <div style={modalActionsStyle}>
              <button
                onClick={async () => {
                  const success = await handleSubmit();

                  if (success) {
                    setTimeout(() => {
                      setShowForm(false);
                      resetForm();
                      setMessage("");
                    }, 1200);
                  }
                }}
                style={primaryBtnStyle}
              >
                {editingId ? "Update" : "Add"}
              </button>

              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                  setMessage("");
                  setError("");
                }}
                style={cancelBtnStyle}
              >
                Cancel
              </button>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Address;
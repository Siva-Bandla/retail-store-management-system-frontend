import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useOffline } from "../context/OfflineContext";
import { parseApiError } from "../utils/parseApiError";
import OfflineFallback from "../components/OfflineFallback";
import "./Form.css";

function UserProfile() {
  const { user, setUser, loading: authLoading } = useAuth();
  const { isOffline } = useOffline();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!user?.userId) {
      setLoading(false);
      return;
    }

    const fetchUser = async () => {
      setLoadError("");
      setLoading(true);
      setErrors({});

      try {
        const res = await API.get(`/users/${user.userId}`);

        setForm({
          name: res.data.name ?? "",
          phone: res.data.phone ?? "",
          email: res.data.email ?? user?.email ?? ""
        });
      } catch (err) {
        const apiErrors = parseApiError(err);

        if (err.response?.status === 401) {
          navigate("/login");
          return;
        }

        if (!err.response || err.code === "ERR_NETWORK" || err.message === "Network Error") {
          setLoadError("Unable to load profile while backend is unplugged.");
        } else {
          setErrors({
            form: apiErrors.form || apiErrors.general || "Failed to load profile"
          });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [user?.userId, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: ""
    }));
  };

  const validate = () => {
    const newErrors = {};

    if (!form.name.trim()) {
      newErrors.name = "Name is required";
    }

    if (!form.phone.trim()) {
      newErrors.phone = "Phone is required";
    } else if (!/^[0-9]{10}$/.test(form.phone)) {
      newErrors.phone = "Phone must be 10 digits";
    }

    return newErrors;
  };

  const handleUpdate = async () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (!user?.userId) {
      setErrors({ form: "You must be logged in to update your profile." });
      return;
    }

    try {
      setErrors({});
      setSuccess("");

      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim()
      };

      const res = await API.put(`/users/${user.userId}`, payload);

      setSuccess("Profile updated successfully!");

      setUser((prev) =>
        prev
          ? {
            ...prev,
            name: res.data.name ?? prev.name,
            phone: res.data.phone ?? prev.phone
          }
          : prev
      );

      setTimeout(() => {
        setSuccess("");
      }, 1200);
    } catch (err) {
      const fieldErrors = parseApiError(err);

      if (fieldErrors.general) {
        fieldErrors.form = fieldErrors.general;
        delete fieldErrors.general;
      }

      setErrors(fieldErrors);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="form-container">
        <h2>Personal Info</h2>
        <p>Loading profile... ⏳</p>
      </div>
    );
  }

  if (isOffline || loadError) {
    return (
      <div className="page-container">
        <OfflineFallback
          message={loadError || "Profile unavailable while backend is unplugged."}
        />
      </div>
    );
  }

  return (
    <div className="form-container">
      <h2>Personal Info</h2>

      {success && <p className="success-text">{success}</p>}
      {errors.form && <p className="error-text">{errors.form}</p>}

      <input
        name="email"
        value={form.email}
        readOnly
        disabled
        className="form-input read-only-field"
        placeholder="Email"
      />

      <input
        name="name"
        value={form.name}
        onChange={handleChange}
        placeholder="Name"
      />
      {errors.name && <p className="field-error-text">{errors.name}</p>}

      <input
        name="phone"
        value={form.phone}
        onChange={handleChange}
        placeholder="Phone"
      />
      {errors.phone && <p className="field-error-text">{errors.phone}</p>}

      <button onClick={handleUpdate}>Update Profile</button>
    </div>
  );
}

export default UserProfile;

import { useEffect, useState } from "react";
import API from "../../services/api";
import { useOffline } from "../../context/OfflineContext";
import OfflineFallback from "../../components/OfflineFallback";
import useStatus from "../../hooks/useStatus";
import { useAuth } from "../../context/AuthContext";

function AdminUsers() {

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { isOffline } = useOffline();
  const { user } = useAuth();
  const { showSuccess, showError, clearStatus, StatusUI } = useStatus();

  const [selectedRole, setSelectedRole] = useState({});

  const normalizeRole = (role) => {
    if (!role) return "";
    if (typeof role === "string") {
      return role.startsWith("ROLE_") ? role.replace(/^ROLE_/, "") : role;
    }
    if (Array.isArray(role)) {
      return normalizeRole(role[0]);
    }
    if (typeof role === "object" && role !== null) {
      return normalizeRole(role.name || role.role || role.authority);
    }
    return "";
  };

  const getUserRole = (user) => {
    return normalizeRole(user.role ?? user.roles ?? user.authorities ?? "");
  };

  const fetchUsers = async () => {
    setLoadError("");
    setLoading(true);

    try {
      const res = await API.get("/users");
      setUsers(res.data || []);
    } catch (err) {
      setUsers([]);
      setLoadError("Unable to load users while backend is unplugged.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    clearStatus();
    fetchUsers();
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <h1>Manage Users</h1>
        <h3 style={{marginTop: "50px"}}>Loading users... ⏳</h3>
      </div>
    );
  }

  if (isOffline || loadError) {
    return (
      <div className="page-container">
        <OfflineFallback message={loadError || "Users unavailable while backend is unplugged."} />
      </div>
    );
  }

  const updateRole = async (id, role, userEmail) => {
    clearStatus();

    const normalizedRole = normalizeRole(role);

    try {
      await API.patch(`/users/${id}/role`, { role: normalizedRole });


      showSuccess(`Role for ${userEmail} updated to ${normalizedRole}.`);

      setSelectedRole((prev) => ({ ...prev, [id]: normalizedRole }));
      fetchUsers();

    } catch (err) {
      console.error("Unable to update user role:", err);

      const msg =
        err.response?.data?.message || `Failed to update role for ${userEmail}.`;

      showError(msg);
    }
  };

  const roles = ["CUSTOMER", "ADMIN"];

  return (
    <div className="page-container">
      <h1>Manage Users</h1>
      {StatusUI}

      <div className="card-grid">
        {users.map((u) => {
          const currentRole = getUserRole(u)?.toUpperCase().trim();
          return (
            <div key={u.id} className="card">
              <h3>{u.email}</h3>
              <p>Role: {currentRole || "N/A"}</p>
              <p>User ID: {u.id}</p>
              <div className="form-actions action-row">
                <select
                  className="form-input small-select"
                  value={roles.includes(selectedRole[u.id] ?? currentRole)
                    ? (selectedRole[u.id] ?? currentRole)
                    : ""}
                  onChange={(e) => setSelectedRole((prev) => ({ ...prev, [u.id]: e.target.value }))}
                >
                  <option value="" disabled>
                    Select role
                  </option>
                  {roles.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
                <button
                  className="btn-primary"
                  disabled={(selectedRole[u.id] ?? currentRole) === currentRole || u.email === user?.email}
                  onClick={() => updateRole(u.id, selectedRole[u.id] ?? currentRole, u.email)}
                >
                  Update Role
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default AdminUsers;
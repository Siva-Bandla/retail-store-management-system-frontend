import { NavLink, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useOffline } from "../context/OfflineContext";
import "./Navbar.css";

function Navbar() {
  const [theme, setTheme] = useState(() => {
    // Load theme from localStorage or default to 'light'
    return localStorage.getItem("theme") || "light";
  });
  const [categories, setCategories] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const categoryRef = useRef(null);

  const { user, logout } = useAuth();
  const { isOffline } = useOffline();
  const navigate = useNavigate();

  const hasRole = (role) => {
    if (!user) return false;

    const roles = user.roles || [];

    return (
      user.role === role ||
      user.role === `ROLE_${role}` ||
      roles.includes(role) ||
      roles.includes(`ROLE_${role}`)
    );
  };

  const isAdmin = hasRole("ADMIN");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === "light" ? "dark" : "light");
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error(err);
    }
    navigate("/login");
  };

  const normalizeCategories = (data) => {
    if (Array.isArray(data)) return data;
    return [];
  };

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await API.get("/categories");
        setCategories(normalizeCategories(response.data));
      } catch {
        setCategories([]);
        setDropdownOpen(false);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    if (isOffline) {
      setDropdownOpen(false);
      setMobileOpen(false);
      setProfileOpen(false);
    }
  }, [isOffline]);

  useEffect(() => {
    const handleClickOutside = (event) => {

      // Profile dropdown
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }

      // Category dropdown
      if (categoryRef.current && !categoryRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("click", handleClickOutside);

    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  return (
    <nav className="navbar">
      <div className="nav-brand">
        <span>Retail Store</span>
        {/* <button
          className="nav-toggle"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? "✕" : "☰"}
        </button> */}
      </div>

      <div className={`nav-links${mobileOpen ? " open" : ""}`}>
        <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : undefined)} onClick={() => setMobileOpen(false)}>Home</NavLink>

        <div className="nav-item dropdown" ref={categoryRef}>
          <button
            className={`dropdown-toggle ${isOffline ? "disabled" : ""}`}
            onClick={() => {
              if (!isOffline) {
                setDropdownOpen(!dropdownOpen);
              }
            }}
            aria-disabled={isOffline}
          >
            Categories {dropdownOpen ? "▾" : "▸"}
          </button>

          {dropdownOpen && !isOffline && (
            <ul className="dropdown-menu">
              {categories.length > 0 ? (
                <>
                  <li>
                    <NavLink
                      to="/products"
                      onClick={() => {
                        setDropdownOpen(false);
                        setMobileOpen(false);
                      }}
                    >
                      All Categories
                    </NavLink>
                  </li>

                  {categories.map((category) => (
                    <li key={category.id}>
                      <NavLink
                        to={`/products/category/${category.id}`}
                        className={({ isActive }) => (isActive ? "active" : undefined)}
                        onClick={() => {
                          setDropdownOpen(false);
                          setMobileOpen(false);
                        }}
                      >
                        {category.name}
                      </NavLink>
                    </li>
                  ))}
                </>
              ) : (
                <li>
                  <span className="dropdown-placeholder">No categories available</span>
                </li>
              )}
            </ul>
          )}
        </div>

        {user && (
          <>
            <NavLink to="/orders" className={({ isActive }) => (isActive ? "active" : undefined)} onClick={() => setMobileOpen(false)}>My Orders</NavLink>
          </>
        )}

        {!user && (
          <>
            <NavLink to="/login" className={({ isActive }) => (isActive ? "active" : undefined)} onClick={() => setMobileOpen(false)}>Login</NavLink>
            <NavLink to="/register" className={({ isActive }) => (isActive ? "active" : undefined)} onClick={() => setMobileOpen(false)}>Register</NavLink>
          </>
        )}
      </div>

      <div className="nav-controls">
        <button
          className="cart-btn"
          onClick={() => {
            if (!user) {
              navigate("/login", { state: { from: "/cart" } });
            } else {
              navigate("/cart");
            }
          }}
        >
          🛒
        </button>

        {user && (
          <div className="profile-dropdown" ref={profileRef}>

            {/* Profile Icon Button */}
            <button
              className="profile-btn"
              onClick={(e) => {
                e.stopPropagation();
                setProfileOpen(!profileOpen);
              }}
            >
              👤
            </button>

            {/* Dropdown */}
            {profileOpen && (
              <ul className="profile-menu">

                <li>
                  <NavLink
                    to="/profile"
                    onClick={() => setProfileOpen(false)}
                  >
                    Personal Info
                  </NavLink>
                </li>

                <li>
                  <NavLink
                    to="/address"
                    onClick={() => setProfileOpen(false)}
                  >
                    Address Details
                  </NavLink>
                </li>

                <li>
                  <NavLink
                    to="/change-password"
                    onClick={() => setProfileOpen(false)}
                  >
                    Change Password
                  </NavLink>
                </li>

                {isAdmin && (
                  <>
                    <li>
                      <NavLink
                        to="/admin/products"
                        onClick={() => setProfileOpen(false)}
                      >
                        Manage Products
                      </NavLink>
                    </li>
                    <li>
                      <NavLink
                        to="/admin/categories"
                        onClick={() => setProfileOpen(false)}
                      >
                        Manage Categories
                      </NavLink>
                    </li>
                    <li>
                      <NavLink
                        to="/admin/inventories"
                        onClick={() => setProfileOpen(false)}
                      >
                        Manage Inventories
                      </NavLink>
                    </li>
                    <li>
                      <NavLink
                        to="/admin/orders"
                        onClick={() => setProfileOpen(false)}
                      >
                        Manage Orders
                      </NavLink>
                    </li>
                    <li>
                      <NavLink
                        to="/admin/users"
                        onClick={() => setProfileOpen(false)}
                      >
                        Manage Users
                      </NavLink>
                    </li>
                    <li>
                      <NavLink
                        to="/admin/batch-upload"
                        onClick={() => setProfileOpen(false)}
                      >
                        Batch Jobs
                      </NavLink>
                    </li>
                  </>
                )}

                <li>
                  <NavLink
                    to="/login"
                    onClick={() => {
                      setProfileOpen(false);
                      handleLogout();
                    }}
                  >
                    Logout
                  </NavLink>
                </li>

              </ul>
            )}
          </div>
        )}

        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === "light" ? "🌙" : "☀️"}
        </button>
      </div>
    </nav>
  );
}

export default Navbar;

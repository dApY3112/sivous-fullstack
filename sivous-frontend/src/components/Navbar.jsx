// src/components/Navbar.jsx
import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { getAuthUser, logout } from "../auth";

function Navbar() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => getAuthUser());

  useEffect(() => {
    const handler = () => {
      setUser(getAuthUser());
    };

    // Lắng nghe khi auth state đổi (login / logout)
    window.addEventListener("auth-changed", handler);

    return () => {
      window.removeEventListener("auth-changed", handler);
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/"); // về home sau khi logout
  };

  const isAdmin = user && user.role === "admin";

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div
          className="navbar-logo"
          onClick={() => navigate("/")}
          style={{ cursor: "pointer" }}
        >
          SiVous Clean
        </div>
        <nav className="navbar-links">
          <NavLink
            to="/"
            className={({ isActive }) =>
              "navbar-link" + (isActive ? " active" : "")
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/services"
            className={({ isActive }) =>
              "navbar-link" + (isActive ? " active" : "")
            }
          >
            Services
          </NavLink>
          
          <NavLink
            to="/booking"
            className={({ isActive }) =>
              "navbar-link" + (isActive ? " active" : "")
            }
          >
            Booking
          </NavLink>
          <NavLink 
            to="/my-booking"
            className={({ isActive }) =>
              "navbar-link" + (isActive ? " active" : "")
            }
          >
            My Booking
          </NavLink>
          <NavLink
            to="/about"
            className={({ isActive }) =>
              "navbar-link" + (isActive ? " active" : "")
            }
          >
            About
          </NavLink>
          <NavLink
            to="/contact"
            className={({ isActive }) =>
              "navbar-link" + (isActive ? " active" : "")
            }
          >
            Contact
          </NavLink>

          {/* Chỉ hiện link Admin khi là admin */}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                "navbar-link" + (isActive ? " active" : "")
              }
            >
              Admin
            </NavLink>
          )}

          {/* Bên phải: Login / Logout + email */}
          {!user && (
            <NavLink
              to="/login"
              className={({ isActive }) =>
                "navbar-link" + (isActive ? " active" : "")
              }
            >
              Login
            </NavLink>
          )}

          {user && (
            <>
              <span className="navbar-user-email">
                {user.email}
              </span>
              <button
                type="button"
                className="btn btn-outline"
                style={{ marginLeft: "8px" }}
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export default Navbar;

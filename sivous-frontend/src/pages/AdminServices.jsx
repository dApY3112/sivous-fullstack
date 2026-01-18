// src/pages/AdminServices.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../api/apiClient";
import AdminServicesTable from "../components/AdminServicesTable";
import { getAuthToken, logout } from "../auth";
const defaultServiceForm = {
  name: "",
  description: "",
  base_price: "",
  price_unit: "€/h",
  city: "",
};

function AdminServices() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState(defaultServiceForm);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState(null);

  const navigate = useNavigate();

const fetchServices = async () => {
  try {
    setLoading(true);
    setError(null);
    const res = await apiClient.get("/services");
    setServices(res.data || []);
  } catch (err) {
    console.error(err);
    if (err.response?.status === 401 || err.response?.status === 403) {
      logout();
      navigate("/login", { state: { from: "/admin/services" } });
      return;
    }
    setError("Failed to fetch services");
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  if (!getAuthToken()) {
    navigate("/login", { state: { from: "/admin/services" } });
    return;
  }
  fetchServices();
}, [navigate]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((f) => ({ ...f, [name]: value }));
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);

    try {
      if (!formData.name || !formData.base_price) {
        setCreateError("Name and base price are required");
        setCreating(false);
        return;
      }

      await apiClient.post("/services", {
        name: formData.name,
        description: formData.description || "",
        base_price: Number(formData.base_price),
        price_unit: formData.price_unit || "€/h",
        city: formData.city || null,
      });

      setFormData(defaultServiceForm);
      await fetchServices();
    } catch (err) {
      console.error(err);
      setCreateError("Failed to create service");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h2 className="admin-title">Admin</h2>
        <div className="admin-menu">
          <div
            className="admin-menu-item"
            onClick={() => navigate("/admin")}
          >
            Bookings
          </div>
          <div
            className="admin-menu-item admin-menu-item-active"
            onClick={() => navigate("/admin/services")}
          >
            Services
          </div>
        </div>
        <div className="admin-summary">
          <div className="admin-summary-item">
            <div className="admin-summary-label">Total services</div>
            <div className="admin-summary-value">
              {services.length}
            </div>
          </div>
        </div>
      </aside>

      <section className="admin-content">
        <header className="admin-header">
          <div>
            <h1 className="section-title">Services management</h1>
            <p className="section-subtitle">
              View and create cleaning services that will later be visible on
              the public website and used for bookings.
            </p>
          </div>
          <button
            className="btn btn-outline"
            onClick={fetchServices}
            disabled={loading}
          >
            Refresh
          </button>
        </header>

        <div className="section">
          <h2 className="section-title" style={{ fontSize: "1.1rem" }}>
            Add new service
          </h2>
          <form
            className="booking-form"
            style={{ marginTop: 8, marginBottom: 16 }}
            onSubmit={handleCreateService}
          >
            <div className="form-row-inline">
              <div className="form-row">
                <label className="label" htmlFor="name">
                  Name *
                </label>
                <input
                  id="name"
                  name="name"
                  className="input"
                  value={formData.name}
                  onChange={handleFormChange}
                  placeholder="Regular home cleaning"
                  required
                />
              </div>
              <div className="form-row">
                <label className="label" htmlFor="base_price">
                  Base price (€) *
                </label>
                <input
                  id="base_price"
                  name="base_price"
                  className="input"
                  type="number"
                  min="0"
                  step="0.1"
                  value={formData.base_price}
                  onChange={handleFormChange}
                  placeholder="30"
                  required
                />
              </div>
            </div>

            <div className="form-row-inline">
              <div className="form-row">
                <label className="label" htmlFor="price_unit">
                  Price unit
                </label>
                <input
                  id="price_unit"
                  name="price_unit"
                  className="input"
                  value={formData.price_unit}
                  onChange={handleFormChange}
                  placeholder="€/h"
                />
              </div>
              <div className="form-row">
                <label className="label" htmlFor="city">
                  Default city
                </label>
                <input
                  id="city"
                  name="city"
                  className="input"
                  value={formData.city}
                  onChange={handleFormChange}
                  placeholder="Helsinki, Espoo..."
                />
              </div>
            </div>

            <div className="form-row">
              <label className="label" htmlFor="description">
                Description
              </label>
              <textarea
                id="description"
                name="description"
                className="textarea"
                value={formData.description}
                onChange={handleFormChange}
                placeholder="Short description of the service..."
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={creating}
            >
              {creating ? "Creating..." : "Create service"}
            </button>

            {createError && (
              <div
                className="admin-info admin-info-error"
                style={{ marginTop: 8 }}
              >
                {createError}
              </div>
            )}
          </form>
        </div>

        <div className="section">
          <h2 className="section-title" style={{ fontSize: "1.1rem" }}>
            Existing services
          </h2>
          <AdminServicesTable
            services={services}
            loading={loading}
            error={error}
          />
        </div>
      </section>
    </div>
  );
}

export default AdminServices;

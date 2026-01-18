// src/pages/AdminCleaners.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../api/apiClient";
import { getAuthToken, logout } from "../auth";

function AdminCleaners() {
  const [cleaners, setCleaners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    notes: "",
  });
  const [creating, setCreating] = useState(false);

  const navigate = useNavigate();

  const fetchCleaners = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.get("/cleaners");
      setCleaners(res.data || []);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        logout();
        navigate("/login", { state: { from: "/admin/cleaners" } });
        return;
      }
      setError("Failed to load cleaners");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!getAuthToken()) {
      navigate("/login", { state: { from: "/admin/cleaners" } });
      return;
    }
    fetchCleaners();
  }, [navigate]);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      setCreating(true);
      await apiClient.post("/cleaners", form);
      setForm({
        name: "",
        email: "",
        phone: "",
        city: "",
        notes: "",
      });
      fetchCleaners();
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || "Failed to create cleaner"
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="section admin-layout">
      <aside className="admin-sidebar">
        <h2 className="admin-title">Admin panel</h2>
        <p className="admin-subtitle">
          Manage cleaners who can be assigned to bookings.
        </p>

        <div className="admin-summary">
          <div className="admin-summary-item">
            <div className="admin-summary-label">Total cleaners</div>
            <div className="admin-summary-value">{cleaners.length}</div>
          </div>
          <div className="admin-summary-item">
            <div className="admin-summary-label">Active</div>
            <div className="admin-summary-value">
              {cleaners.filter((c) => c.is_active === 1).length}
            </div>
          </div>
        </div>
      </aside>

      <section className="admin-content">
        <header className="admin-header">
          <div>
            <h1 className="section-title">Cleaners</h1>
            <p className="section-subtitle">
              Add and manage cleaners that can be assigned to bookings.
            </p>
          </div>
          <button className="btn btn-outline" onClick={fetchCleaners}>
            Refresh
          </button>
        </header>

        <div className="admin-two-columns">
          <div className="admin-card">
            <h2 className="admin-card-title">Add new cleaner</h2>
            <form onSubmit={handleCreate} className="booking-form">
              <div className="form-row">
                <label className="label" htmlFor="name">
                  Name *
                </label>
                <input
                  id="name"
                  name="name"
                  className="input"
                  value={form.name}
                  onChange={handleFormChange}
                  required
                />
              </div>
              <div className="form-row">
                <label className="label" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  className="input"
                  type="email"
                  value={form.email}
                  onChange={handleFormChange}
                />
              </div>
              <div className="form-row">
                <label className="label" htmlFor="phone">
                  Phone
                </label>
                <input
                  id="phone"
                  name="phone"
                  className="input"
                  value={form.phone}
                  onChange={handleFormChange}
                />
              </div>
              <div className="form-row">
                <label className="label" htmlFor="city">
                  City
                </label>
                <input
                  id="city"
                  name="city"
                  className="input"
                  value={form.city}
                  onChange={handleFormChange}
                />
              </div>
              <div className="form-row">
                <label className="label" htmlFor="notes">
                  Notes
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  className="input"
                  rows={3}
                  value={form.notes}
                  onChange={handleFormChange}
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={creating}
              >
                {creating ? "Saving..." : "Add cleaner"}
              </button>
            </form>
          </div>

          <div className="admin-card">
            <h2 className="admin-card-title">All cleaners</h2>
            {loading && <div className="admin-info">Loading...</div>}
            {error && (
              <div className="admin-info admin-info-error">{error}</div>
            )}
            {!loading && !error && cleaners.length === 0 && (
              <div className="admin-info">No cleaners yet.</div>
            )}
            {!loading && cleaners.length > 0 && (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Contact</th>
                    <th>City</th>
                    <th>Active</th>
                  </tr>
                </thead>
                <tbody>
                  {cleaners.map((c) => (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>
                        <div>{c.email || "-"}</div>
                        <div className="admin-subtext">
                          {c.phone || ""}
                        </div>
                      </td>
                      <td>{c.city || "-"}</td>
                      <td>{c.is_active ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>
    </section>
  );
}

export default AdminCleaners;

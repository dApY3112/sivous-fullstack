// src/components/AdminServicesTable.jsx
import React from "react";

function AdminServicesTable({ services, loading, error }) {
  if (loading) {
    return <div className="admin-info">Loading services...</div>;
  }

  if (error) {
    return (
      <div className="admin-info admin-info-error">
        Failed to load services. Please try again later.
      </div>
    );
  }

  if (!services || services.length === 0) {
    return <div className="admin-info">No services found.</div>;
  }

  return (
    <div className="admin-table-wrapper">
      <table className="admin-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Description</th>
            <th>Base price</th>
            <th>Unit</th>
            <th>City</th>
            <th>Active</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {services.map((s) => (
            <tr key={s.id}>
              <td>{s.id}</td>
              <td>{s.name}</td>
              <td className="admin-notes-cell">
                {s.description || "-"}
              </td>
              <td>{s.base_price != null ? `${s.base_price} €` : "-"}</td>
              <td>{s.price_unit || "€/h"}</td>
              <td>{s.city || "-"}</td>
              <td>{s.is_active === 0 ? "No" : "Yes"}</td>
              <td>
                {s.created_at
                  ? new Date(s.created_at).toLocaleString()
                  : "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminServicesTable;

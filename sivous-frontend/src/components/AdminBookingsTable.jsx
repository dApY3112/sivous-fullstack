// src/components/AdminBookingsTable.jsx
import React from "react";

const STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_CLASSES = {
  pending: "status-badge status-pending",
  confirmed: "status-badge status-confirmed",
  completed: "status-badge status-completed",
  cancelled: "status-badge status-cancelled",
};



function AdminBookingsTable({ bookings, loading, error, onStatusChange, cleaners = [], onAssignCleaner, onEditTime,}) {
  if (loading) {
    return <div className="admin-info">Loading bookings...</div>;
  }

  if (error) {
    return (
      <div className="admin-info admin-info-error">
        Failed to load bookings. Please try again later.
      </div>
    );
  }

  if (!bookings || bookings.length === 0) {
    return <div className="admin-info">No bookings yet.</div>;
  }

  const handleStatusSelect = (id, e) => {
    const newStatus = e.target.value;
    if (onStatusChange) {
      onStatusChange(id, newStatus);
    }
  };
const handleCleanerSelect = (id, e) => {
  const val = e.target.value;
  const cleanerId = val === "" ? null : Number(val);
  if (onAssignCleaner) {
    onAssignCleaner(id, cleanerId);
  }
};
  return (
    <div className="admin-table-wrapper">
      <table className="admin-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Created</th>
            <th>Customer</th>
            <th>Contact</th>
            <th>City</th>
            <th>Service</th>
            <th>Date &amp; Time</th>
            <th>Hours</th>
            <th>Est. price (€)</th>
            <th>Payment</th>   
            <th>Cleaner</th>
            <th>Status</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>{b.id}</td>
              <td>
                {b.created_at
                  ? new Date(b.created_at).toLocaleString()
                  : "-"}
              </td>
              <td>{b.full_name}</td>
              <td>
                <div>{b.email}</div>
                <div className="admin-subtext">{b.phone}</div>
              </td>
              <td>{b.city}</td>
              <td>{b.service_type}</td>
              <td>
                {b.booking_date}{" "}
                <span className="admin-subtext">{b.booking_time}</span>
              </td>
              <td>{b.hours}</td>
              <td>
                {b.estimated_price != null
                  ? `${Number(b.estimated_price).toFixed(2)} €`
                  : "-"}
              </td>
              <td>
                <span className="status-badge">
                  {b.payment_status || "unpaid"}
                </span>
              </td>
              <td>
                <select
                  className="select select-sm"
                  value={b.cleaner_id || ""}
                  onChange={(e) => handleCleanerSelect(b.id, e)}
                >
                  <option value="">Unassigned</option>
                  {cleaners
                    .filter((c) => c.is_active === 1)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
                {b.cleaner_name && (
                  <div className="admin-subtext">
                    {b.cleaner_name}
                  </div>
                )}
              </td>
              <td>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span
                    className={STATUS_CLASSES[b.status] || "status-badge"}
                  >
                    {STATUS_LABELS[b.status] || b.status || "pending"}
                  </span>
                  <select
                    value={b.status || "pending"}
                    onChange={(e) => handleStatusSelect(b.id, e)}
                    className="select select-sm"
                  >
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  {onEditTime && (
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() => onEditTime(b)}
                    >
                      Edit time
                    </button>
                  )}
                </div>
              </td>
              <td className="admin-notes-cell">
                {b.notes ? b.notes : "-"}
              </td>
            
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminBookingsTable;

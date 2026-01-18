// src/pages/AdminDashboard.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";          // <-- thêm
import apiClient from "../api/apiClient";
import AdminBookingsTable from "../components/AdminBookingsTable";
import { getAuthToken, logout } from "../auth";
import { Link } from "react-router-dom";
function AdminDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [cityFilter, setCityFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); 
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [cleaners, setCleaners] = useState([]);
  const navigate = useNavigate();
  const fetchCleaners = async () => {
  try {
    const res = await apiClient.get("/cleaners");
    setCleaners(res.data || []);
  } catch (err) {
    console.error("Failed to load cleaners for assignment:", err);
  }
};
  useEffect(() => {
    if (!getAuthToken()) {
      navigate("/login", { state: { from: "/admin" } });
      return;
    }
    let cancelled = false;

  async function fetchBookings() {
    try {
      setLoading(true);
      setError(null);
      const [bookRes, cleanerRes] = await Promise.all([
        apiClient.get("/bookings"),
        apiClient.get("/cleaners"),
      ]);
      if (!cancelled) {
        setBookings(bookRes.data || []);
        setCleaners(cleanerRes.data || []);
      }
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        logout();
        navigate("/login", { state: { from: "/admin" } });
        return;
      }
      if (!cancelled) {
        setError("Failed to fetch bookings");
      }
    } finally {
      if (!cancelled) setLoading(false);
    }
  }

  fetchBookings();

  return () => {
    cancelled = true;
  };
}, [navigate]);

  // Tạo list city & service để filter options
  const uniqueCities = useMemo(() => {
    const set = new Set(
      bookings
        .map((b) => b.city)
        .filter((c) => c && c.trim().length > 0)
    );
    return Array.from(set);
  }, [bookings]);
const handleStatusChange = async (bookingId, newStatus) => {
  try {
    // Optimistic UI: update local trước
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, status: newStatus } : b
      )
    );

    await apiClient.patch(`/bookings/${bookingId}/status`, {
      status: newStatus,
    });
  } catch (err) {
    console.error("Failed to update status:", err);
    // Nếu fail, reload lại list từ server
    try {
      const res = await apiClient.get("/bookings");
      setBookings(res.data || []);
    } catch (e) {
      console.error("Also failed to refetch bookings:", e);
      setError("Failed to update booking status");
    }
  }
};

const handleAssignCleaner = async (bookingId, cleanerId) => {
  try {
    // Optimistic update
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              cleaner_id: cleanerId || null,
              cleaner_name:
                cleaners.find((c) => c.id === cleanerId)?.name || null,
            }
          : b
      )
    );

    await apiClient.patch(`/bookings/${bookingId}/assign-cleaner`, {
      cleanerId,
    });
  } catch (err) {
    console.error("Failed to assign cleaner:", err.response?.data || err.message);

    const msg = err.response?.data?.message;
    if (err.response?.status === 409 && msg) {
      alert(msg);
    }

    // rollback bằng cách refetch bookings
    try {
      const res = await apiClient.get("/bookings");
      setBookings(res.data || []);
    } catch (e) {
      console.error("Also failed to refetch bookings:", e);
    }
  }
};

const handleEditBookingTime = async (booking) => {
  try {
    // hỏi date mới (giữ nguyên nếu user bấm Cancel)
    const newDate =
      window.prompt(
        "New date (YYYY-MM-DD):",
        booking.booking_date || ""
      ) || booking.booking_date;

    const newTime =
      window.prompt(
        "New time (HH:MM):",
        booking.booking_time?.slice(0, 5) || ""
      ) || booking.booking_time?.slice(0, 5);

    const newHoursStr =
      window.prompt(
        "New duration (hours):",
        String(booking.hours || 2)
      ) || String(booking.hours || 2);

    const newHours = Number(newHoursStr);
    if (!newDate || !newTime || !newHours) {
      return; // user cancel → không làm gì
    }

    await apiClient.patch(`/bookings/${booking.id}/time`, {
      date: newDate,
      time: newTime,
      hours: newHours,
    });

    // refetch bookings cho chắc
    const res = await apiClient.get("/bookings");
    setBookings(res.data || []);
  } catch (err) {
    console.error(
      "Failed to edit booking time:",
      err.response?.data || err.message
    );
    const msg = err.response?.data?.message;
    if (err.response?.status === 409 && msg) {
      alert(msg); // conflict overlap
    } else if (msg) {
      alert(msg);
    } else {
      alert("Could not update booking time. Please try again.");
    }
  }
};

  const uniqueServices = useMemo(() => {
    const set = new Set(
      bookings
        .map((b) => b.service_type)
        .filter((s) => s && s.trim().length > 0)
    );
    return Array.from(set);
  }, [bookings]);

  // Apply filter
const filteredBookings = useMemo(() => {
  return bookings.filter((b) => {
    if (
      cityFilter &&
      !b.city?.toLowerCase().includes(cityFilter.toLowerCase())
    ) {
      return false;
    }
    if (
      serviceFilter &&
      !b.service_type
        ?.toLowerCase()
        .includes(serviceFilter.toLowerCase())
    ) {
      return false;
    }
    if (statusFilter !== "all") {
      if ((b.status || "pending") !== statusFilter) {
        return false;
      }
    }
    if (paymentFilter !== "all") {
      const p = b.payment_status || "unpaid";
      if (p !== paymentFilter) return false;
    }
    return true;
  });
}, [bookings, cityFilter, serviceFilter, statusFilter, paymentFilter]);

  const statusCounts = useMemo(() => {
  const counts = {
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
  };
  for (const b of bookings) {
    const s = b.status || "pending";
    if (counts[s] !== undefined) {
      counts[s]++;
    }
  }
  return counts;
}, [bookings]);

  const totalBookings = bookings.length;
  const filteredCount = filteredBookings.length;

  return (
    
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <h2 className="admin-title">Admin</h2>
        <div className="admin-menu">
          <div className="admin-menu-item admin-menu-item-active"
          onClick={() => navigate("/admin")}>
            Bookings
          </div>
          <div
            className="admin-menu-item"
            onClick={() => navigate("/admin/services")}
          >
            Services
          </div>
          <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <a
              href="/admin/cleaners"
              className="btn btn-outline"
              style={{ textAlign: "center" }}
            >
              Manage Cleaners
            </a>
          </div>
              <Link
                to="/admin/schedule"
                className="btn btn-outline"
                style={{ textAlign: "center" }}
              >
                Schedule view
              </Link>
        </div>
      <div className="admin-summary">
        <div className="admin-summary-item">
          <div className="admin-summary-label">Total bookings</div>
          <div className="admin-summary-value">
            {bookings.length}
          </div>
        </div>

        <div className="admin-summary-item">
          <div className="admin-summary-label">Pending</div>
          <div className="admin-summary-value">
            {statusCounts.pending}
          </div>
        </div>

        <div className="admin-summary-item">
          <div className="admin-summary-label">Confirmed</div>
          <div className="admin-summary-value">
            {statusCounts.confirmed}
          </div>
        </div>

        <div className="admin-summary-item">
          <div className="admin-summary-label">Completed</div>
          <div className="admin-summary-value">
            {statusCounts.completed}
          </div>
        </div>

        <div className="admin-summary-item">
          <div className="admin-summary-label">Cancelled</div>
          <div className="admin-summary-value">
            {statusCounts.cancelled}
          </div>
        </div>
      </div>
      </aside>

      <section className="admin-content">
        <header className="admin-header">
          <div>
            <h1 className="section-title">Bookings overview</h1>
            <p className="section-subtitle">
              View latest booking requests from the SiVous Clean website.
            </p>
          </div>
          <button
            className="btn btn-outline"
            onClick={() => window.location.reload()}
          >
            Refresh
          </button>
        </header>

        <div className="admin-filters">
          <div className="form-row">
            <label className="label" htmlFor="cityFilter">
              City filter
            </label>
            <select
              id="cityFilter"
              className="select"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
            >
              <option value="">All cities</option>
              {uniqueCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <label className="label" htmlFor="serviceFilter">
              Service filter
            </label>
            <select
              id="serviceFilter"
              className="select"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
            >
              <option value="">All services</option>
              {uniqueServices.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* ⭐ Thêm block này cho status filter ⭐ */}
          <div className="form-row">
            <label className="label" htmlFor="statusFilter">
              Status filter
            </label>
            <select
              id="statusFilter"
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="form-row">
              <label className="label" htmlFor="paymentFilter">
                Payment filter
              </label>
              <select
                id="paymentFilter"
                className="select"
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
              >
                <option value="all">All payments</option>
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
              </select>
          </div>
          {/* ⭐ Hết phần thêm ⭐ */}
        </div>
              
        <AdminBookingsTable
          bookings={filteredBookings}
          loading={loading}
          error={error}
          onStatusChange={handleStatusChange}
          cleaners={cleaners}
          onAssignCleaner={handleAssignCleaner}
          onEditTime={handleEditBookingTime}
        />
      </section>
    </div>
  );
}

export default AdminDashboard;

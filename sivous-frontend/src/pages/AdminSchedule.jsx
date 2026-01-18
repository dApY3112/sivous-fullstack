// src/pages/AdminSchedule.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../api/apiClient";
import { getAuthToken, logout } from "../auth";

const DAY_START = 8;   // 8:00
const DAY_END = 20;    // 20:00

function parseDateTime(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  let t = timeStr;
  if (t.includes(".")) {
    t = t.split(".")[0]; // cắt bỏ .000000 nếu có
  }
  if (t.length === 5) {
    t = `${t}:00`;
  }
  return new Date(`${dateStr}T${t}`);
}

function normalizeDate(value) {
  if (!value) return null;

  // Nếu đã là 'YYYY-MM-DD' thì dùng luôn
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  // Nếu là ISO datetime như '2025-11-29T22:00:00.000Z'
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;

  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function AdminSchedule() {
  const [bookings, setBookings] = useState([]);
  const [cleaners, setCleaners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  });

  const navigate = useNavigate();

  useEffect(() => {
    if (!getAuthToken()) {
      navigate("/login", { state: { from: "/admin/schedule" } });
      return;
    }

    let cancelled = false;

    async function fetchData() {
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
        console.error("Failed to load schedule data:", err);
        if (err.response?.status === 401 || err.response?.status === 403) {
          logout();
          navigate("/login", { state: { from: "/admin/schedule" } });
          return;
        }
        if (!cancelled) {
          setError("Failed to load bookings or cleaners.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const hoursRange = useMemo(
    () =>
      Array.from({ length: DAY_END - DAY_START }, (_, i) => DAY_START + i),
    []
  );

  // bookings trong ngày được chọn, bỏ cancelled
const bookingsForDay = useMemo(() => {
  return bookings.filter((b) => {
    const dateStr = normalizeDate(b.booking_date);
    return (
      dateStr === selectedDate &&
      (b.status || "pending") !== "cancelled"
    );
  });
}, [bookings, selectedDate]);

  // Gom theo cleaner (bao gồm một nhóm "unassigned")
  const scheduleByCleaner = useMemo(() => {
    const map = new Map();

    // hàng cho unassigned
    map.set("unassigned", {
      label: "Unassigned",
      cleanerId: null,
      bookings: [],
    });

    cleaners.forEach((c) => {
      map.set(c.id, {
        label: c.name,
        cleanerId: c.id,
        bookings: [],
      });
    });

    for (const b of bookingsForDay) {
      const key = b.cleaner_id || "unassigned";
      if (!map.has(key)) {
        map.set(key, {
          label: "Unassigned",
          cleanerId: null,
          bookings: [],
        });
      }
      map.get(key).bookings.push(b);
    }

    return Array.from(map.values());
  }, [bookingsForDay, cleaners]);

  // check 1 slot giờ có booking hay không
  const getSlotStatus = (row, hour) => {
    const startSlot = new Date(`${selectedDate}T${String(hour).padStart(2, "0")}:00:00`);
    const endSlot = new Date(
      `${selectedDate}T${String(hour + 1).padStart(2, "0")}:00:00`
    );

    for (const b of row.bookings) {
    const dateStr = normalizeDate(b.booking_date);
    if (!dateStr) continue;

    const start = parseDateTime(dateStr, b.booking_time);
    if (!start) continue;

    const end = new Date(
        start.getTime() + (Number(b.hours) || 0) * 60 * 60 * 1000
    );

    if (start < endSlot && end > startSlot) {
        return {
        busy: true,
        label: `Booking #${b.id}`,
        service: b.service_type,
        };
    }
    }


    return { busy: false };
  };

  return (
    <section className="section admin-layout">
      <aside className="admin-sidebar">
        <h2 className="admin-title">Schedule</h2>
        <p className="admin-subtitle">
          Daily schedule by cleaner. Each cell is a one-hour slot.
        </p>

        <div className="admin-summary">
          <div className="admin-summary-item">
            <div className="admin-summary-label">Selected date</div>
            <div className="admin-summary-value">
              {selectedDate}
            </div>
          </div>
          <div className="admin-summary-item">
            <div className="admin-summary-label">Bookings that day</div>
            <div className="admin-summary-value">
              {bookingsForDay.length}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 20 }}>
          <button
            className="btn btn-outline"
            onClick={() => navigate("/admin")}
          >
            Back to bookings table
          </button>
        </div>
      </aside>

      <section className="admin-content">
        <header className="admin-header">
          <div>
            <h1 className="section-title">Daily cleaner schedule</h1>
            <p className="section-subtitle">
              View which cleaners are busy or free in each one-hour slot.
            </p>
          </div>

          <div className="form-row">
            <label className="label" htmlFor="scheduleDate">
              Date
            </label>
            <input
              id="scheduleDate"
              type="date"
              className="input"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </header>

        {loading && <p>Loading schedule...</p>}
        {error && (
          <p style={{ color: "#b91c1c", marginBottom: 12 }}>{error}</p>
        )}

        {!loading && !error && (
          <div className="admin-schedule-wrapper">
            <table className="admin-table admin-schedule-table">
              <thead>
                <tr>
                  <th>Cleaner</th>
                  {hoursRange.map((h) => (
                    <th key={h}>{`${String(h).padStart(2, "0")}:00`}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scheduleByCleaner.map((row) => (
                  <tr key={row.cleanerId ?? "unassigned"}>
                    <td className="admin-schedule-cleaner">
                      {row.label}
                    </td>
                    {hoursRange.map((h) => {
                      const slot = getSlotStatus(row, h);
                      return (
                        <td
                          key={h}
                          className={
                            slot.busy
                              ? "schedule-slot schedule-slot-busy"
                              : "schedule-slot schedule-slot-free"
                          }
                          title={
                            slot.busy
                              ? `${slot.label} – ${slot.service}`
                              : "Free"
                          }
                        >
                          {slot.busy ? "Busy" : ""}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="admin-schedule-legend">
              <span className="schedule-slot schedule-slot-busy legend-box" />{" "}
              Busy slot&nbsp;&nbsp;
              <span className="schedule-slot schedule-slot-free legend-box" />{" "}
              Free slot
            </div>
          </div>
        )}
      </section>
    </section>
  );
}

export default AdminSchedule;

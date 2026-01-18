// src/pages/MyBooking.jsx
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import apiClient from "../api/apiClient";

function formatDateTime(dateStr, timeStr) {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    const datePart = isNaN(d.getTime())
      ? dateStr
      : d.toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        });

    let timePart = "";
    if (timeStr) {
      let t = timeStr;
      if (t.includes(".")) t = t.split(".")[0];
      if (t.length === 5) t = `${t}:00`;
      const dt = new Date(`${datePart} ${t}`);
      if (!isNaN(dt.getTime())) {
        timePart = dt.toLocaleTimeString(undefined, {
          hour: "2-digit",
          minute: "2-digit",
        });
      } else {
        timePart = timeStr;
      }
    }

    return timePart ? `${datePart} ${timePart}` : datePart;
  } catch {
    return `${dateStr} ${timeStr ?? ""}`;
  }
}

function formatOnlyDate(dateStr) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const STATUS_LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

function getStatusBadgeClass(status) {
  switch (status) {
    case "confirmed":
      return "badge badge-confirmed";
    case "completed":
      return "badge badge-completed";
    case "cancelled":
      return "badge badge-cancelled";
    case "pending":
    default:
      return "badge badge-pending";
  }
}

function getPaymentBadgeClass(status) {
  switch (status) {
    case "paid":
      return "badge badge-paid";
    case "refunded":
      return "badge badge-refunded";
    case "unpaid":
    default:
      return "badge badge-unpaid";
  }
}

function MyBooking() {
  const [bookingId, setBookingId] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [searched, setSearched] = useState(false);

  const location = useLocation();

  const currentStatus = result?.status || "pending";
  const paymentStatus = result?.payment_status || "unpaid";

  const createdStep = !!result;
  const paymentStepDone = paymentStatus === "paid";
  const confirmedStepDone =
    currentStatus === "confirmed" || currentStatus === "completed";
  const cleanerStepDone = !!result?.cleaner_name;
  const completedStepDone = currentStatus === "completed";
  const cancelledStep = currentStatus === "cancelled";

  // helper: gọi API tìm booking, optional markPaid nếu từ Stripe success
  const searchBooking = async (
    id,
    emailValue,
    markPaidFlag = false
  ) => {
    try {
      setLoading(true);
      setError(null);
      setSearched(false);

      // load booking lần 1
      const res = await apiClient.post("/bookings/public-search", {
        bookingId: id,
        email: emailValue,
      });

      let booking = res.data;

      // nếu URL có paid=1 và booking chưa paid -> gọi API mark-paid
      if (markPaidFlag && booking.payment_status !== "paid") {
        try {
          await apiClient.post(`/bookings/${booking.id}/mark-paid`, {
            email: booking.email,
          });
          // load lại booking sau khi mark-paid
          const res2 = await apiClient.post("/bookings/public-search", {
            bookingId: id,
            email: emailValue,
          });
          booking = res2.data;
        } catch (err) {
          console.error("Failed to mark booking as paid:", err.response?.data || err.message);
          // không throw, chỉ log, vì booking vẫn xem được
        }
      }

      setResult(booking);
    } catch (err) {
      console.error("MyBooking search error:", err.response?.data || err);
      const msg =
        err.response?.data?.message ||
        "Could not find booking. Please check your ID and email.";
      setError(msg);
      setResult(null);
    } finally {
      setLoading(false);
      setSearched(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!bookingId.trim() || !email.trim()) {
      setError("Please enter both Booking ID and email.");
      return;
    }
    const id = bookingId.trim();
    const mail = email.trim();
    await searchBooking(id, mail, false);
  };

  // thêm handler Pay now
  const handlePayNow = async () => {
    if (!result) return;
    try {
      const res = await apiClient.post(`/bookings/${result.id}/pay`, {
        email: result.email,
      });
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        alert("Could not start payment. Please try again.");
      }
    } catch (err) {
      console.error("Pay now error:", err.response?.data || err.message);
      const msg =
        err.response?.data?.message ||
        "Could not start payment. Please try again.";
      alert(msg);
    }
  };

  // Khi load từ link email: /my-booking?id=...&email=...&paid=1
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const idParam = params.get("id");
    const emailParam = params.get("email");
    const paidParam = params.get("paid");

    if (idParam && emailParam) {
      setBookingId(idParam);
      setEmail(emailParam);
      const shouldMarkPaid = paidParam === "1";
      searchBooking(idParam, emailParam, shouldMarkPaid);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.search]);

  return (
    <section className="section">
      <div className="container narrow">
        <h1 className="section-title">My booking</h1>
        <p className="section-subtitle">
          Check the status of your cleaning booking by entering the Booking ID
          and the email you used when booking.
        </p>

        <form className="booking-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label className="label" htmlFor="bookingId">
              Booking ID
            </label>
            <input
              id="bookingId"
              className="input"
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
              placeholder="e.g. 18"
            />
          </div>

          <div className="form-row">
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          {error && (
            <div className="form-error" style={{ marginBottom: 8 }}>
              {error}
            </div>
          )}

          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Searching..." : "Find my booking"}
          </button>
        </form>

        {searched && !loading && result && (
          <>
            <div className="mybooking-result">
              <h2 className="section-title" style={{ fontSize: "1.2rem" }}>
                Booking details
              </h2>

              <div className="card">
                <div className="card-row">
                  <span className="card-label">Booking ID</span>
                  <span className="card-value">#{result.id}</span>
                </div>

                <div className="card-row">
                  <span className="card-label">Name</span>
                  <span className="card-value">{result.full_name}</span>
                </div>

                <div className="card-row">
                  <span className="card-label">Service</span>
                  <span className="card-value">{result.service_type}</span>
                </div>

                <div className="card-row">
                  <span className="card-label">City & address</span>
                  <span className="card-value">
                    {result.city} – {result.address}
                  </span>
                </div>

                <div className="card-row">
                  <span className="card-label">Date & time</span>
                  <span className="card-value">
                    {formatDateTime(result.booking_date, result.booking_time)}
                  </span>
                </div>

                <div className="card-row">
                  <span className="card-label">Duration</span>
                  <span className="card-value">{result.hours} hours</span>
                </div>

                <div className="card-row">
                  <span className="card-label">Estimated price</span>
                  <span className="card-value">
                    {result.estimated_price != null
                      ? `${Number(result.estimated_price).toFixed(2)} €`
                      : "-"}
                  </span>
                </div>

                <div className="card-row">
                  <span className="card-label">Status</span>
                  <span className="card-value">
                    <span className={getStatusBadgeClass(currentStatus)}>
                      {STATUS_LABELS[currentStatus] || currentStatus}
                    </span>
                  </span>
                </div>

                <div className="card-row">
                  <span className="card-label">Payment</span>
                  <span className="card-value">
                    <span className={getPaymentBadgeClass(paymentStatus)}>
                      {paymentStatus}
                    </span>
                    {paymentStatus === "unpaid" && (
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{
                          marginLeft: 8,
                          padding: "2px 10px",
                          fontSize: "0.8rem",
                        }}
                        onClick={handlePayNow}
                      >
                        Pay now
                      </button>
                    )}
                  </span>
                </div>

                <div className="card-row">
                  <span className="card-label">Cleaner</span>
                  <span className="card-value">
                    {result.cleaner_name
                      ? `${result.cleaner_name}${
                          result.cleaner_email
                            ? ` (${result.cleaner_email})`
                            : ""
                        }`
                      : "Not assigned yet"}
                  </span>
                </div>

                {result.notes && (
                  <div className="card-row">
                    <span className="card-label">Notes</span>
                    <span className="card-value">{result.notes}</span>
                  </div>
                )}

                {result.created_at && (
                  <div className="card-row">
                    <span className="card-label">Created at</span>
                    <span className="card-value">
                      {formatOnlyDate(result.created_at)}
                    </span>
                  </div>
                )}
              </div>
            </div>
{/* TIMELINE */}
            <div className="mybooking-timeline">
              <h2 className="section-title" style={{ fontSize: "1.2rem" }}>
                Booking timeline
              </h2>
              <p className="section-subtitle" style={{ marginBottom: 12 }}>
                This timeline shows the main steps of your booking.
              </p>

              <ol className="timeline">
                {/* step 1: created */}
                <li className={`timeline-item ${createdStep ? "done" : ""}`}>
                  <div className="timeline-dot" />
                  <div className="timeline-content">
                    <div className="timeline-title">Booking created</div>
                    <div className="timeline-desc">
                      Your booking request was created in the system.
                    </div>
                  </div>
                </li>

                {/* step 2: payment */}
                <li
                  className={`timeline-item ${
                    paymentStepDone ? "done" : ""
                  }`}
                >
                  <div className="timeline-dot" />
                  <div className="timeline-content">
                    <div className="timeline-title">Payment</div>
                    <div className="timeline-desc">
                      {paymentStepDone
                        ? "Payment has been received."
                        : "Payment has not been completed yet."}
                    </div>
                  </div>
                </li>

                {/* step 3: confirmed */}
                <li
                  className={`timeline-item ${
                    confirmedStepDone ? "done" : ""
                  }`}
                >
                  <div className="timeline-dot" />
                  <div className="timeline-content">
                    <div className="timeline-title">Booking confirmed</div>
                    <div className="timeline-desc">
                      {confirmedStepDone
                        ? "The booking has been confirmed by the admin."
                        : "Waiting for confirmation from the admin team."}
                    </div>
                  </div>
                </li>

                {/* step 4: cleaner assigned */}
                <li
                  className={`timeline-item ${
                    cleanerStepDone ? "done" : ""
                  }`}
                >
                  <div className="timeline-dot" />
                  <div className="timeline-content">
                    <div className="timeline-title">Cleaner assigned</div>
                    <div className="timeline-desc">
                      {cleanerStepDone
                        ? `Cleaner ${result.cleaner_name} has been assigned.`
                        : "Cleaner has not been assigned yet."}
                    </div>
                  </div>
                </li>

                {/* step 5: completed / cancelled */}
                <li
                  className={`timeline-item ${
                    completedStepDone || cancelledStep ? "done" : ""
                  }`}
                >
                  <div className="timeline-dot" />
                  <div className="timeline-content">
                    <div className="timeline-title">
                      {cancelledStep ? "Booking cancelled" : "Service completed"}
                    </div>
                    <div className="timeline-desc">
                      {cancelledStep
                        ? "This booking has been cancelled."
                        : completedStepDone
                        ? "The cleaning service has been completed."
                        : "The service has not been completed yet."}
                    </div>
                  </div>
                </li>
              </ol>
            </div>
          </>
        )}

        {searched && !loading && !result && !error && (
          <p style={{ marginTop: 16 }}>
            No booking found for the given ID and email.
          </p>
        )}
      </div>
    </section>
  );
}

export default MyBooking;

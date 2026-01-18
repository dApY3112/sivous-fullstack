// src/pages/BookingSuccess.jsx
import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import apiClient from "../api/apiClient";

function BookingSuccess() {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [bookingInfo, setBookingInfo] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const sessionId = searchParams.get("session_id");
    if (!sessionId) {
      setLoading(false);
      setError("Missing Stripe session info. If you paid, we will still verify manually.");
      return;
    }

    let cancelled = false;

    async function verify() {
      try {
        setLoading(true);
        const res = await apiClient.get("/payments/verify-session", {
          params: { session_id: sessionId },
        });
        if (!cancelled) {
          setBookingInfo(res.data?.booking || null);
          setError(null);
        }
      } catch (err) {
        console.error("Verify payment error:", err.response?.data || err.message);
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              "We could not verify your payment automatically."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    verify();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  return (
    <section className="section">
      <div className="section-header">
        <h1 className="section-title">Thank you for your payment</h1>
        <p className="section-subtitle">
          Your booking and payment have been received. We will contact you soon
          to confirm all details.
        </p>
      </div>

      {loading && <p>Verifying your payment with Stripe...</p>}

      {!loading && error && (
        <p style={{ color: "#b91c1c", marginBottom: 12 }}>{error}</p>
      )}

      {!loading && bookingInfo && (
        <div
          style={{
            border: "1px solid #e5e7eb",
            borderRadius: 8,
            padding: 12,
            marginBottom: 16,
          }}
        >
          <p>
            <strong>Booking ID:</strong> {bookingInfo.id}
          </p>
          <p>
            <strong>Name:</strong> {bookingInfo.full_name}
          </p>
          <p>
            <strong>Service:</strong> {bookingInfo.service_type}
          </p>
          <p>
            <strong>Estimated price:</strong>{" "}
            {bookingInfo.estimated_price != null
              ? `${Number(bookingInfo.estimated_price).toFixed(2)} €`
              : "-"}
          </p>
          <p>
            <strong>Payment status:</strong> {bookingInfo.payment_status}
          </p>
          <p>
            <strong>Booking status:</strong> {bookingInfo.status}
          </p>
        </div>
      )}

      <Link to="/" className="btn btn-primary">
        Back to homepage
      </Link>
    </section>
  );
}

export default BookingSuccess;

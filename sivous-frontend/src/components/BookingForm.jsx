import React, { useEffect, useMemo, useState } from "react";
import apiClient from "../api/apiClient";

const defaultForm = {
  fullName: "",
  email: "",
  phone: "",
  city: "",
  address: "",
  serviceType: "",
  date: "",
  time: "",
  hours: 2,
  notes: "",
};

function BookingForm({ preselectedService }) {
  const [formData, setFormData] = useState({
    ...defaultForm,
    serviceType: preselectedService || "",
  });
  const [status, setStatus] = useState(null); // "success" | "error" | null
  const [submitting, setSubmitting] = useState(false);

  const [backendServices, setBackendServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [lastBookingId, setLastBookingId] = useState(null);
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState(null);
  // Danh sách service default (nếu chưa có gì trong DB vẫn dùng tạm)
  const baseServiceOptions = [
    "Regular home cleaning",
    "Deep cleaning",
    "Move-out cleaning",
    "Office cleaning",
  ];

  // Fetch services từ backend
  useEffect(() => {
    let cancelled = false;

    async function fetchServices() {
      try {
        setServicesLoading(true);
        const res = await apiClient.get("/services");
        if (!cancelled) {
          const names = (res.data || [])
            .map((s) => s.name)
            .filter((n) => typeof n === "string" && n.trim().length > 0);
          setBackendServices(names);
        }
      } catch (err) {
        console.error("Failed to load services for booking:", err);
        if (!cancelled) {
          setBackendServices([]);
        }
      } finally {
        if (!cancelled) setServicesLoading(false);
      }
    }

    fetchServices();

    return () => {
      cancelled = true;
    };
  }, []);

  // Gộp baseServiceOptions + backendServices + preselectedService
  const serviceOptions = useMemo(() => {
    const set = new Set(baseServiceOptions);
    backendServices.forEach((name) => set.add(name));
    if (preselectedService && preselectedService.trim().length > 0) {
      set.add(preselectedService);
    }
    return Array.from(set);
  }, [backendServices, preselectedService]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((f) => ({ ...f, [name]: value }));
    setStatus(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    setPayError(null);
    setSubmitting(true);

    try {
      const res = await apiClient.post("/bookings", {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        city: formData.city,
        address: formData.address,
        serviceType: formData.serviceType,
        date: formData.date,
        time: formData.time,
        hours: Number(formData.hours),
        notes: formData.notes,
      });

      const newId = res.data?.id;
      setLastBookingId(newId || null);

      setStatus("success");
      setFormData({
        ...defaultForm,
        serviceType: preselectedService || "",
      });
    } catch (err) {
        const serverMsg = err.response?.data?.message;
        console.error("Booking error:", err.response?.data || err.message);
        if (serverMsg) {
          alert(serverMsg); // hoặc setError state để show đẹp hơn trong UI
        }
        setStatus("error");
    } finally {
      setSubmitting(false);
    }
  };
    const handlePayNow = async () => {
    if (!lastBookingId) return;
    setPayLoading(true);
    setPayError(null);

    try {
      const res = await apiClient.post(
        "/payments/create-checkout-session",
        { bookingId: lastBookingId }
      );

      const url = res.data?.url;
      if (url) {
        window.location.href = url; // redirect to Stripe Checkout
      } else {
        setPayError("Payment session could not be created.");
      }
    } catch (err) {
      console.error("Payment error:", err.response?.data || err.message);
      setPayError(
        err.response?.data?.message ||
          "Could not start payment. Please try again."
      );
    } finally {
      setPayLoading(false);
    }
  };

  return (
    <form className="booking-form" onSubmit={handleSubmit}>
      <div className="section-header">
        <h2 className="section-title">Book a cleaning</h2>
        <p className="section-subtitle">
          Choose service, time, and contact details. We support Helsinki, Espoo, Vantaa and other Finnish cities.
        </p>
      </div>

      <div className="form-row-inline">
        <div className="form-row">
          <label className="label" htmlFor="fullName">
            Full name *
          </label>
          <input
            id="fullName"
            name="fullName"
            className="input"
            value={formData.fullName}
            onChange={handleChange}
            required
            placeholder="e.g. Sean Hoang"
          />
        </div>
        <div className="form-row">
          <label className="label" htmlFor="email">
            Email *
          </label>
          <input
            id="email"
            name="email"
            className="input"
            type="email"
            value={formData.email}
            onChange={handleChange}
            required
            placeholder="you@example.com"
          />
        </div>
      </div>

      <div className="form-row-inline">
        <div className="form-row">
          <label className="label" htmlFor="phone">
            Phone (Finnish or international) *
          </label>
          <input
            id="phone"
            name="phone"
            className="input"
            value={formData.phone}
            onChange={handleChange}
            required
            placeholder="+358..."
          />
        </div>
        <div className="form-row">
          <label className="label" htmlFor="city">
            City in Finland *
          </label>
          <input
            id="city"
            name="city"
            className="input"
            value={formData.city}
            onChange={handleChange}
            required
            placeholder="Helsinki, Espoo, Oulu..."
          />
        </div>
      </div>

      <div className="form-row">
        <label className="label" htmlFor="address">
          Exact address *
        </label>
        <input
          id="address"
          name="address"
          className="input"
          value={formData.address}
          onChange={handleChange}
          required
          placeholder="Street name, apartment number, postal code"
        />
      </div>

      <div className="form-row-inline">
        <div className="form-row">
          <label className="label" htmlFor="serviceType">
            Service type *
          </label>
          <select
            id="serviceType"
            name="serviceType"
            className="select"
            value={formData.serviceType}
            onChange={handleChange}
            required
          >
            <option value="">
              {servicesLoading ? "Loading services..." : "Select service"}
            </option>
            {serviceOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="form-row">
          <label className="label" htmlFor="hours">
            Estimated hours *
          </label>
          <input
            id="hours"
            name="hours"
            className="input"
            type="number"
            min="1"
            max="10"
            value={formData.hours}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <div className="form-row-inline">
        <div className="form-row">
          <label className="label" htmlFor="date">
            Date *
          </label>
          <input
            id="date"
            name="date"
            className="input"
            type="date"
            value={formData.date}
            onChange={handleChange}
            required
          />
        </div>
        <div className="form-row">
          <label className="label" htmlFor="time">
            Start time *
          </label>
          <input
            id="time"
            name="time"
            className="input"
            type="time"
            value={formData.time}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <div className="form-row">
        <label className="label" htmlFor="notes">
          Extra notes (pets, building access, parking…)
        </label>
        <textarea
          id="notes"
          name="notes"
          className="textarea"
          value={formData.notes}
          onChange={handleChange}
          placeholder="Tell us anything we should know before arriving."
        />
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        disabled={submitting}
      >
        {submitting ? "Sending..." : "Submit booking request"}
      </button>

      {status === "success" && (
        <div style={{ marginTop: 8 }}>
          <div
            style={{
              color: "#16a34a",
              fontSize: "0.9rem",
              marginBottom: 6,
            }}
          >
            Booking sent! Your request has been saved to the backend.
          </div>

          {lastBookingId && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={handlePayNow}
              disabled={payLoading}
            >
              {payLoading ? "Redirecting to payment..." : "Pay now with card"}
            </button>
          )}

          {payError && (
            <div
              style={{
                color: "#b91c1c",
                fontSize: "0.85rem",
                marginTop: 4,
              }}
            >
              {payError}
            </div>
          )}
        </div>
      )}
      
      {status === "error" && (
        <div style={{ color: "#b91c1c", fontSize: "0.9rem", marginTop: 8 }}>
          Something went wrong. Please try again.
        </div>
      )}
    </form>
  );
}

export default BookingForm;

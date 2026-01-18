// src/pages/Services.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ServiceCard from "../components/ServiceCard.jsx";
import apiClient from "../api/apiClient";

function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function fetchServices() {
      try {
        setLoading(true);
        setError(null);
        const res = await apiClient.get("/services");
        if (!cancelled) {
          setServices(res.data || []);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError("Failed to fetch services from server.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchServices();

    return () => {
      cancelled = true;
    };
  }, []);

  // Map từ API sang props cho ServiceCard
  const mappedServices = services.map((s) => ({
    id: s.id,
    name: s.name,
    price:
      s.base_price != null
        ? `From ${s.base_price} ${s.price_unit || "€/h"}`
        : "Contact for price",
    location: s.city || "Finland",
    description: s.description || "Cleaning service",
    duration: "Varies by apartment size",
    frequency: "One-time or recurring",
    language: "English / Finnish",
  }));

  const handleBookService = (serviceName) => {
    navigate("/booking", { state: { serviceType: serviceName } });
  };

  return (
    <div>
      <section className="section-header">
        <h1 className="section-title">Cleaning services</h1>
        <p className="section-subtitle">
          These services are loaded from the Express + SQL backend. You can manage
          them in the Admin &gt; Services page.
        </p>
      </section>

      <section className="section">
        {loading && <div className="admin-info">Loading services...</div>}
        {error && (
          <div className="admin-info admin-info-error">
            {error}
          </div>
        )}

        {!loading && !error && mappedServices.length === 0 && (
          <div className="admin-info">
            No services available yet. Please add some in the admin panel.
          </div>
        )}

        {!loading && !error && mappedServices.length > 0 && (
          <div className="cards-grid">
            {mappedServices.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                onBook={() => handleBookService(service.name)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Services;

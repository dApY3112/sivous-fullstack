import React from "react";
import { useNavigate } from "react-router-dom";
import ServiceCard from "../components/ServiceCard.jsx";

const demoServices = [
  {
    id: 1,
    name: "Regular home cleaning",
    price: "From 30 €/h",
    location: "Available in Helsinki, Espoo, Vantaa",
    description: "Weekly or bi-weekly cleaning for apartments and houses.",
    duration: "2–4 hours",
    frequency: "Recurring or one-time",
    language: "English / Finnish",
  },
  {
    id: 2,
    name: "Move-out cleaning",
    price: "From 35 €/h",
    location: "Capital region and major Finnish cities",
    description: "Deep cleaning after moving out, suitable for inspections.",
    duration: "4–8 hours",
    frequency: "One-time",
    language: "English / Finnish",
  },
];

function Home() {
  const navigate = useNavigate();

  return (
    <div>
      <section className="hero">
        <div>
          <h1 className="hero-title">
            Book trusted cleaning services
            <br />
            anywhere in Finland
          </h1>
          <p className="hero-subtitle">
            SiVous helps you easily schedule home and office cleaning with verified cleaners.
            Simple booking, transparent pricing, and support in English and Finnish.
          </p>

          <div className="hero-badges">
            <span className="badge">Helsinki · Espoo · Vantaa · Oulu · Tampere</span>
            <span className="badge">English & Finnish speaking cleaners</span>
            <span className="badge">Invoice & receipts for Kela tax deduction</span>
          </div>

          <div className="hero-actions">
            <button className="btn btn-primary" onClick={() => navigate("/booking")}>
              Book now
            </button>
            <button className="btn btn-outline" onClick={() => navigate("/services")}>
              View services
            </button>
          </div>
        </div>

        <div className="hero-card">
          <h2 className="section-title">How it works</h2>
          <ol style={{ marginTop: 8, fontSize: "0.9rem", color: "#4b5563" }}>
            <li>1. Choose your city and service type.</li>
            <li>2. Pick a date and time that fits your schedule.</li>
            <li>3. We confirm by email and send a cleaner to your home.</li>
            <li>4. Pay by invoice or online (handled in backend later).</li>
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <h2 className="section-title">Popular services</h2>
          <p className="section-subtitle">
            Tailored for students, families, and professionals living in Finland.
          </p>
        </div>
        <div className="cards-grid">
          {demoServices.map((s) => (
            <ServiceCard
              key={s.id}
              service={s}
              onBook={() => navigate("/booking", { state: { serviceType: s.name } })}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export default Home;

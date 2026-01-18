import React from "react";

function About() {
  return (
    <div>
      <section className="section-header">
        <h1 className="section-title">About SiVous Clean</h1>
        <p className="section-subtitle">
          A simple platform for booking cleaning services in Finland, built with React, Express, and SQL.
        </p>
      </section>

      <section className="section" style={{ fontSize: "0.95rem", color: "#4b5563" }}>
        <p style={{ marginBottom: 12 }}>
          SiVous Clean is designed for international students, families, and professionals
          living in Finland who want an easy way to book reliable cleaning services.
        </p>
        <p style={{ marginBottom: 12 }}>
          The frontend is built with React and will later communicate with an Express.js
          backend connected to a SQL database. In the backend we can handle bookings,
          user accounts, invoices, and cleaners&apos; schedules.
        </p>
        <p>
          This project can be extended to support authentication, payment integration,
          and admin dashboards for service providers across Finnish cities.
        </p>
      </section>
    </div>
  );
}

export default About;

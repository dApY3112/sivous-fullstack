import React from "react";

function Contact() {
  return (
    <div>
      <section className="section-header">
        <h1 className="section-title">Contact & Support</h1>
        <p className="section-subtitle">
          In a production system, this page would send messages to support via the backend.
        </p>
      </section>

      <section className="section">
        <div className="booking-form">
          <div className="form-row">
            <label className="label" htmlFor="name">
              Name
            </label>
            <input id="name" className="input" placeholder="Your name" />
          </div>
          <div className="form-row">
            <label className="label" htmlFor="email">
              Email
            </label>
            <input id="email" className="input" placeholder="you@example.com" />
          </div>
          <div className="form-row">
            <label className="label" htmlFor="message">
              Message
            </label>
            <textarea
              id="message"
              className="textarea"
              placeholder="Tell us how we can help."
            />
          </div>
          <button className="btn btn-primary" type="button">
            Send (mock)
          </button>
          <p style={{ fontSize: "0.8rem", color: "#6b7280" }}>
            For now, this button just demonstrates the UI. Later, it will call the Express
            backend and store messages in your SQL database.
          </p>
        </div>
      </section>
    </div>
  );
}

export default Contact;

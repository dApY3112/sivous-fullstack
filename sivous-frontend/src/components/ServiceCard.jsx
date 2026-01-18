import React from "react";

function ServiceCard({ service, onBook }) {
  return (
    <div className="service-card">
      <div className="service-card-header">
        <div>
          <div className="service-name">{service.name}</div>
          <div className="service-location">{service.location}</div>
        </div>
        <div className="service-price">{service.price}</div>
      </div>
      <div className="service-description">{service.description}</div>
      <div className="service-meta">
        <span>{service.duration}</span>
        <span>{service.frequency}</span>
        <span>{service.language}</span>
      </div>
      {onBook && (
        <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={onBook}>
          Book now
        </button>
      )}
    </div>
  );
}

export default ServiceCard;

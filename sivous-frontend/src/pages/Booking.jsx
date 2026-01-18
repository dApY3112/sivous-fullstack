import React from "react";
import { useLocation } from "react-router-dom";
import BookingForm from "../components/BookingForm.jsx";

function Booking() {
  const location = useLocation();
  const preselectedService = location.state?.serviceType || "";

  return (
    <div>
      <section className="section">
        <BookingForm preselectedService={preselectedService} />
      </section>
    </div>
  );
}

export default Booking;

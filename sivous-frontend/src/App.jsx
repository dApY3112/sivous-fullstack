// src/App.jsx
import React from "react";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import Home from "./pages/Home.jsx";
import Services from "./pages/Services.jsx";
import Booking from "./pages/Booking.jsx";
import About from "./pages/About.jsx";
import Contact from "./pages/Contact.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminServices from "./pages/AdminServices.jsx"; // <-- thêm
import Login from "./pages/Login.jsx";
import BookingSuccess from "./pages/BookingSuccess.jsx";
import AdminCleaners from "./pages/AdminCleaners.jsx";
import AdminSchedule from "./pages/AdminSchedule.jsx";
import MyBooking from "./pages/MyBooking.jsx";
function App() {
  return (
    <div className="app">
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/booking" element={<Booking />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/admin" element={<AdminDashboard />} />         {/* Bookings */}
          <Route path="/admin/services" element={<AdminServices />} /> {/* Services */}
          <Route path="/login" element={<Login />} />
          <Route path="/booking-success" element={<BookingSuccess />} />
          <Route path="/admin/cleaners" element={<AdminCleaners />} /> {/* Cleaners */}
          <Route path="/admin/schedule" element={<AdminSchedule />} />
          <Route path="/my-booking" element={<MyBooking />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;

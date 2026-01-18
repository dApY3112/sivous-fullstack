import React from "react";

function Footer() {
  return (
    <footer className="footer">
      <div>
        © {new Date().getFullYear()} SiVous Clean · Home & Office Cleaning in Finland
      </div>
      <div>Made with React · Booking system ready for Express + SQL backend</div>
    </footer>
  );
}

export default Footer;

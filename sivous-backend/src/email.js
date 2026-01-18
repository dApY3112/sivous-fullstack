// src/email.js
import nodemailer from "nodemailer";
import { config } from "./config.js";

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!config.email.host || !config.email.user || !config.email.pass) {
    console.warn("⚠️ Email config missing, emails will NOT be sent.");
    return null;
  }

  transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.secure,
    auth: {
      user: config.email.user,
      pass: config.email.pass,
    },
  });

  return transporter;
}

// URL frontend để tạo link "View my booking"
const FRONTEND_BASE_URL =
  process.env.FRONTEND_BASE_URL || "http://localhost:5173";

/**
 * Gửi email xác nhận cho khách
 * booking: object chứa thông tin booking
 * bookingId: ID trong database (dùng hiện trong email + tạo link)
 */
export async function sendCustomerBookingEmail(booking, bookingId) {
  const t = getTransporter();
  if (!t) return;

  const {
    fullName,
    email,
    phone,
    serviceType,
    date,
    time,
    hours,
    city,
    address,
    notes,
    estimatedPrice, // nhớ set trong route nếu có
  } = booking;

  const viewLink = `${FRONTEND_BASE_URL}/my-booking?id=${bookingId}&email=${encodeURIComponent(
    email
  )}`;

  const estimatedPriceText =
    typeof estimatedPrice === "number"
      ? `${estimatedPrice.toFixed(2)} €`
      : "-";

  const textBody = `
Hi ${fullName},

Thank you for your booking with SiVous Clean!

Here is a summary of your request:

Booking ID:   ${bookingId}
Service:      ${serviceType}
Date & time:  ${date} at ${time}
Duration:     ${hours} hour(s)
City:         ${city}
Address:      ${address}
Estimated:    ${estimatedPriceText}

Status:       pending
Payment:      unpaid

You can view your booking here:
${viewLink}

If you need to change or cancel your appointment, please reply to this email.

Best regards,
SiVous Clean
  `.trim();

  const htmlBody = `
    <p>Hi ${fullName},</p>
    <p>Thank you for your booking with <strong>SiVous Clean</strong>!</p>

    <h3>Booking information</h3>
    <ul>
      <li><strong>Booking ID:</strong> ${bookingId}</li>
      <li><strong>Service:</strong> ${serviceType}</li>
      <li><strong>Date &amp; time:</strong> ${date} at ${time}</li>
      <li><strong>Duration:</strong> ${hours} hour(s)</li>
      <li><strong>Estimated price:</strong> ${estimatedPriceText}</li>
      <li><strong>City:</strong> ${city}</li>
      <li><strong>Address:</strong> ${address}</li>
      <li><strong>Notes:</strong> ${notes || "-"}</li>
    </ul>

    <p><strong>Booking status:</strong> pending<br/>
       <strong>Payment status:</strong> unpaid</p>

    <p>You can view your booking any time at the link below:</p>
    <p><a href="${viewLink}" target="_blank">${viewLink}</a></p>

    <p>If you need to change or cancel your appointment, just reply to this email.</p>

    <p>Best regards,<br/>SiVous Clean</p>
  `;

  const mailOptions = {
    from: config.email.from,
    to: email,
    subject: `SiVous Clean – Booking confirmation #${bookingId}`,
    text: textBody,
    html: htmlBody,
  };

  await t.sendMail(mailOptions);
}

/**
 * Gửi email notify cho admin
 */
export async function sendAdminBookingNotification(booking, bookingId) {
  const t = getTransporter();
  if (!t) return;

  const {
    fullName,
    email,
    phone,
    serviceType,
    date,
    time,
    hours,
    city,
    address,
    notes,
    estimatedPrice,
  } = booking;

  const viewLink = `${FRONTEND_BASE_URL}/my-booking?id=${bookingId}&email=${encodeURIComponent(
    email
  )}`;

  const estimatedPriceText =
    typeof estimatedPrice === "number"
      ? `${estimatedPrice.toFixed(2)} €`
      : "-";

  const textBody = `
New booking received:

ID:          ${bookingId}
Customer:    ${fullName}
Email:       ${email}
Phone:       ${phone}
Service:     ${serviceType}
Date & time: ${date} at ${time}
Hours:       ${hours}
Estimated:   ${estimatedPriceText}
City:        ${city}
Address:     ${address}
Notes:       ${notes || "-"}

Status:      pending
Payment:     unpaid

View booking (customer view):
${viewLink}
  `.trim();

  const htmlBody = `
    <h2>New booking received</h2>

    <p><strong>Booking ID:</strong> ${bookingId}</p>
    <p><strong>Customer:</strong> ${fullName}</p>
    <p><strong>Email:</strong> ${email}</p>
    <p><strong>Phone:</strong> ${phone}</p>

    <h3>Service details</h3>
    <ul>
      <li><strong>Service:</strong> ${serviceType}</li>
      <li><strong>Date &amp; time:</strong> ${date} at ${time}</li>
      <li><strong>Duration:</strong> ${hours} hour(s)</li>
      <li><strong>Estimated price:</strong> ${estimatedPriceText}</li>
    </ul>

    <h3>Location</h3>
    <ul>
      <li><strong>City:</strong> ${city}</li>
      <li><strong>Address:</strong> ${address}</li>
      <li><strong>Notes:</strong> ${notes || "-"}</li>
    </ul>

    <p><strong>Status:</strong> pending<br/>
       <strong>Payment:</strong> unpaid</p>

    <p>View booking (customer view):<br/>
      <a href="${viewLink}" target="_blank">${viewLink}</a>
    </p>

    <p>This is an automated notification from the SiVous Clean booking system.</p>
  `;

  const mailOptions = {
    from: config.email.from,
    to: config.email.adminNotify || config.email.from,
    subject: `New booking #${bookingId} – ${serviceType}`,
    text: textBody,
    html: htmlBody,
  };

  await t.sendMail(mailOptions);
}

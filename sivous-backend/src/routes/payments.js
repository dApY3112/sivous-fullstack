// src/routes/payments.js
import express from "express";
import Stripe from "stripe";
import { getDB } from "../db.js";
import { config } from "../config.js";

const router = express.Router();

const stripe = new Stripe(config.stripe.secretKey, {
  apiVersion: "2024-06-20", // hoặc version mới nhất Stripe yêu cầu
});

// POST /api/payments/create-checkout-session
// body: { bookingId: number }
router.post("/create-checkout-session", async (req, res) => {
  try {
    const { bookingId } = req.body || {};
    if (!bookingId) {
      return res.status(400).json({ message: "bookingId is required" });
    }

    const db = getDB();
    const [rows] = await db.query(
      `SELECT id, full_name, email, city, service_type, estimated_price
       FROM bookings
       WHERE id = ?`,
      [bookingId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const booking = rows[0];

    if (booking.estimated_price == null) {
      return res.status(400).json({
        message:
          "This booking does not have an estimated price. Cannot create payment.",
      });
    }

    const amountCents = Math.round(
      Number(booking.estimated_price) * 100
    );

    if (!config.stripe.secretKey) {
      console.warn("Stripe secret key not configured");
      return res
        .status(500)
        .json({ message: "Payment is not configured on the server." });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: booking.email,
      line_items: [
        {
          price_data: {
            currency: "eur",
            unit_amount: amountCents,
            product_data: {
              name: `Cleaning service: ${booking.service_type}`,
              description: `Booking #${booking.id} – ${booking.city || "City not set"}`,
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        bookingId: booking.id.toString(),
      },
      success_url: `${config.stripe.successUrl}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: config.stripe.cancelUrl,
    });

    res.json({
      url: session.url,
      sessionId: session.id,
    });
  } catch (err) {
    console.error("Error creating checkout session:", err);
    res.status(500).json({ message: "Failed to create checkout session" });
  }
});

// GET /api/payments/verify-session?session_id=...
router.get("/verify-session", async (req, res) => {
  try {
    const { session_id } = req.query;
    if (!session_id) {
      return res.status(400).json({ message: "session_id is required" });
    }

    if (!config.stripe.secretKey) {
      return res.status(500).json({ message: "Stripe not configured" });
    }

    const session = await stripe.checkout.sessions.retrieve(session_id);

    // Stripe Checkout metadata: bookingId
    const bookingId = session.metadata?.bookingId;
    if (!bookingId) {
      return res
        .status(400)
        .json({ message: "No bookingId in session metadata" });
    }

    const isPaid =
      session.payment_status === "paid" ||
      session.status === "complete";

    const db = getDB();

    if (isPaid) {
      await db.query(
        `UPDATE bookings
         SET payment_status = 'paid',
             status = CASE WHEN status = 'pending' THEN 'confirmed' ELSE status END
         WHERE id = ?`,
        [bookingId]
      );
    }

    const [rows] = await db.query(
      `SELECT id, full_name, email, service_type,
              estimated_price, status, payment_status
       FROM bookings
       WHERE id = ?`,
      [bookingId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.json({
      booking: rows[0],
      stripeSession: {
        id: session.id,
        payment_status: session.payment_status,
        status: session.status,
      },
    });
  } catch (err) {
    console.error("Error verifying Stripe session:", err);
    res.status(500).json({ message: "Failed to verify payment session" });
  }
});


export default router;

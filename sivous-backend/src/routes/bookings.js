import express from "express";
import { getDB } from "../db.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import {
  sendCustomerBookingEmail,
  sendAdminBookingNotification,
} from "../email.js";
import Stripe from "stripe";
import { config } from "../config.js";
const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || config.stripe.secretKey);
const FRONTEND_BASE_URL = process.env.FRONTEND_BASE_URL || "http://localhost:5173";
/**
 * GET /api/bookings
 * Trả về tối đa 50 booking mới nhất (dùng cho admin UI sau này)
 */
router.get("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getDB();
    const [rows] = await db.query(
      `SELECT 
          b.id,
          b.full_name,
          b.email,
          b.phone,
          b.city,
          b.address,
          b.service_type,
          b.booking_date,
          b.booking_time,
          b.hours,
          b.estimated_price,
          b.notes,
          b.status,
          b.payment_status,
          b.cleaner_id,
          c.name AS cleaner_name,
          c.email AS cleaner_email,
          c.phone AS cleaner_phone,
          b.created_at
       FROM bookings b
       LEFT JOIN cleaners c ON b.cleaner_id = c.id
       ORDER BY b.created_at DESC
       LIMIT 50`
    );
    res.json(rows);
  } catch (err) {
    console.error("Error fetching bookings:", err);
    res.status(500).json({ message: "Failed to fetch bookings" });
  }
});
router.post("/public-search", async (req, res) => {
  try {
    const { bookingId, email } = req.body || {};

    if (!bookingId || !email) {
      return res
        .status(400)
        .json({ message: "bookingId and email are required" });
    }

    const numericId = Number(bookingId);
    if (!numericId || Number.isNaN(numericId)) {
      return res.status(400).json({ message: "Invalid bookingId" });
    }

    const db = getDB();

    const [rows] = await db.query(
      `SELECT 
          b.id,
          b.full_name,
          b.email,
          b.phone,
          b.city,
          b.address,
          b.service_type,
          b.booking_date,
          b.booking_time,
          b.hours,
          b.estimated_price,
          b.status,
          b.payment_status,
          b.notes,
          b.created_at,
          c.name  AS cleaner_name,
          c.email AS cleaner_email,
          c.phone AS cleaner_phone
       FROM bookings b
       LEFT JOIN cleaners c ON b.cleaner_id = c.id
       WHERE b.id = ? AND b.email = ?
       LIMIT 1`,
      [numericId, email]
    );

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ message: "No booking found for this ID and email." });
    }

    // có thể ẩn bớt field nếu muốn
    res.json(rows[0]);
  } catch (err) {
    console.error("Error in public booking search:", err);
    res.status(500).json({ message: "Failed to search booking" });
  }
});
/**
 * POST /api/bookings
 * Body (match với frontend BookingForm):
 * {
 *   fullName, email, phone, city, address,
 *   serviceType, date, time, hours, notes
 * }
 */
router.post("/", async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      city,
      address,
      serviceType,
      date,
      time,
      hours,
      notes,
    } = req.body;

    if (
      !fullName ||
      !email ||
      !phone ||
      !city ||
      !address ||
      !serviceType ||
      !date ||
      !time ||
      !hours
    ) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const db = getDB();
    const numericHours = Number(hours) || 0;

    if (numericHours <= 0) {
      return res.status(400).json({ message: "Hours must be greater than 0" });
    }

    // 🔸 build datetime string cho MySQL (YYYY-MM-DD HH:MM)
    const startDateTime = `${date} ${time}`;

    // 🔸 CHECK CONFLICT: có booking nào (không bị cancelled) overlap không?
    // Điều kiện overlap time range: existing.start < newEnd && existing.end > newStart
    const [conflicts] = await db.query(
      `SELECT id, full_name, booking_date, booking_time, hours
       FROM bookings
       WHERE status <> 'cancelled'
         AND start_at < DATE_ADD(STR_TO_DATE(?, '%Y-%m-%d %H:%i'), INTERVAL ? HOUR)
         AND end_at   > STR_TO_DATE(?, '%Y-%m-%d %H:%i')`,
      [startDateTime, numericHours, startDateTime]
    );

    if (conflicts.length > 0) {
      return res.status(409).json({
        message:
          "The selected time slot is not available. Please choose another time.",
        conflicts,
      });
    }

    // 🔸 Ước lượng giá như trước (nếu bạn đã có phần này)
    let estimatedPrice = null;
    try {
      const [serviceRows] = await db.query(
        "SELECT base_price FROM services WHERE name = ? LIMIT 1",
        [serviceType]
      );
      if (serviceRows.length > 0 && serviceRows[0].base_price != null) {
        const base = Number(serviceRows[0].base_price) || 0;
        estimatedPrice = base * numericHours;
      }
    } catch (e) {
      console.error("Failed to load base_price for estimation:", e.message);
    }

      const [result] = await db.query(
        `INSERT INTO bookings
        (full_name, email, phone, city, address, service_type,
          booking_date, booking_time, start_at, end_at,
          hours, estimated_price, notes, status, payment_status)
        VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, STR_TO_DATE(?, '%Y-%m-%d %H:%i'),
          DATE_ADD(STR_TO_DATE(?, '%Y-%m-%d %H:%i'), INTERVAL ? HOUR),
          ?, ?, ?, 'pending', 'unpaid'
        )`,
        [
          fullName,        // 1
          email,           // 2
          phone,           // 3
          city,            // 4
          address,         // 5
          serviceType,     // 6
          date,            // 7
          time,            // 8
          startDateTime,   // 9  - cho STR_TO_DATE(...)
          startDateTime,   // 10 - cho DATE_ADD(STR_TO_DATE(...))
          numericHours,    // 11 - cho INTERVAL ? HOUR
          numericHours,    // 12 - cho cột hours
          estimatedPrice,  // 13 - cho estimated_price
          notes || null,   // 14 - cho notes
        ]
      );

    const bookingId = result.insertId;

    const bookingData = {
      fullName,
      email,
      phone,
      city,
      address,
      serviceType,
      date,
      time,
      hours: numericHours,
      notes,
      estimatedPrice,
    };

    // email async (như bạn đã có)
    (async () => {
      try {
        await sendCustomerBookingEmail(bookingData, bookingId);
      } catch (e) {
        console.error("Failed to send customer booking email:", e.message);
      }
      try {
        await sendAdminBookingNotification(bookingData, bookingId);
      } catch (e) {
        console.error("Failed to send admin booking notification:", e.message);
      }
    })();

    res.status(201).json({
      id: bookingId,
      message: "Booking created",
    });
  } catch (err) {
    console.error("Error creating booking:", err);
    res.status(500).json({ message: "Failed to create booking" });
  }
});

router.patch("/:id/status", requireAuth, requireAdmin, async (req, res) => {
  try {
    const bookingId = Number(req.params.id);
    const { status } = req.body || {};

    const allowedStatuses = [
      "pending",
      "confirmed",
      "completed",
      "cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const db = getDB();

    const [result] = await db.query(
      "UPDATE bookings SET status = ? WHERE id = ?",
      [status, bookingId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.json({ message: "Status updated", id: bookingId, status });
  } catch (err) {
    console.error("Error updating booking status:", err);
    res.status(500).json({ message: "Failed to update status" });
  }
});
router.patch("/:id/assign-cleaner", requireAuth, requireAdmin, async (req, res) => {
  try {
    const bookingId = Number(req.params.id);
    const { cleanerId } = req.body || {};
    const db = getDB();

    // Lấy thông tin time-range của booking này
    const [bookingRows] = await db.query(
      "SELECT start_at, end_at FROM bookings WHERE id = ?",
      [bookingId]
    );

    if (bookingRows.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const booking = bookingRows[0];
    const startAt = booking.start_at;
    const endAt = booking.end_at;

    // Nếu bỏ gán (cleanerId null) thì không cần check gì
    if (cleanerId != null) {
      // Kiểm tra cleaner có tồn tại & active
      const [cleanerRows] = await db.query(
        "SELECT id FROM cleaners WHERE id = ? AND is_active = 1",
        [cleanerId]
      );
      if (cleanerRows.length === 0) {
        return res
          .status(400)
          .json({ message: "Cleaner not found or inactive" });
      }

      // CHECK CONFLICT cho cleaner này: có job nào overlap không?
      const [conflicts] = await db.query(
        `SELECT id, start_at, end_at
         FROM bookings
         WHERE cleaner_id = ?
           AND status <> 'cancelled'
           AND id <> ?
           AND start_at < ?
           AND end_at   > ?`,
        [cleanerId, bookingId, endAt, startAt]
      );

      if (conflicts.length > 0) {
        return res.status(409).json({
          message:
            "This cleaner is already assigned to another booking in this time range.",
          conflicts,
        });
      }
    }

    const [result] = await db.query(
      "UPDATE bookings SET cleaner_id = ? WHERE id = ?",
      [cleanerId || null, bookingId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.json({ message: "Cleaner assigned", bookingId, cleanerId });
  } catch (err) {
    console.error("Error assigning cleaner:", err);
    res.status(500).json({ message: "Failed to assign cleaner" });
  }
});
router.patch(
  "/:id/time",
  requireAuth,
  requireAdmin,
  async (req, res) => {
    try {
      const bookingId = Number(req.params.id);
      const { date, time, hours } = req.body || {};

      if (!date || !time || !hours) {
        return res
          .status(400)
          .json({ message: "date, time and hours are required" });
      }

      const numericHours = Number(hours) || 0;
      if (numericHours <= 0) {
        return res
          .status(400)
          .json({ message: "Hours must be greater than 0" });
      }

      const db = getDB();

      // kiểm tra booking tồn tại
      const [existingRows] = await db.query(
        "SELECT id FROM bookings WHERE id = ?",
        [bookingId]
      );
      if (existingRows.length === 0) {
        return res.status(404).json({ message: "Booking not found" });
      }

      // 🔧 chuẩn hoá time: nếu dạng HH:MM thì thêm :00
      const normalizedTime =
        time.length === 5 && time.indexOf(":") === 2
          ? `${time}:00`
          : time;

      const startDateTime = `${date} ${normalizedTime}`;

      // 🔍 CHECK CONFLICT: các booking khác (không cancelled) có overlap không
      const [conflicts] = await db.query(
        `SELECT id, full_name, booking_date, booking_time
         FROM bookings
         WHERE id <> ?
           AND status <> 'cancelled'
           AND start_at < DATE_ADD(STR_TO_DATE(?, '%Y-%m-%d %H:%i:%s'), INTERVAL ? HOUR)
           AND end_at   > STR_TO_DATE(?, '%Y-%m-%d %H:%i:%s')`,
        [bookingId, startDateTime, numericHours, startDateTime]
      );

      if (conflicts.length > 0) {
        return res.status(409).json({
          message:
            "The selected time slot overlaps with another booking. Please choose another time.",
          conflicts,
        });
      }

      // ✅ cập nhật lại date/time/start_at/end_at/hours
      const [result] = await db.query(
        `UPDATE bookings
         SET booking_date = ?,
             booking_time = ?,
             start_at = STR_TO_DATE(?, '%Y-%m-%d %H:%i:%s'),
             end_at   = DATE_ADD(
                          STR_TO_DATE(?, '%Y-%m-%d %H:%i:%s'),
                          INTERVAL ? HOUR
                        ),
             hours = ?
         WHERE id = ?`,
        [
          date,            // booking_date
          normalizedTime,  // booking_time (TIME 'HH:MM:SS')
          startDateTime,   // start_at STR_TO_DATE
          startDateTime,   // end_at STR_TO_DATE
          numericHours,    // INTERVAL ? HOUR
          numericHours,    // hours
          bookingId,       // WHERE id = ?
        ]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Booking not found" });
      }

      res.json({ message: "Booking time updated" });
    } catch (err) {
      console.error("Error updating booking time:", err);
      res
        .status(500)
        .json({ message: "Failed to update booking time" });
    }
  }
);
router.post("/:id/pay", async (req, res) => {
  try {
    const bookingId = Number(req.params.id);
    const { email } = req.body || {}; // optional: có thể check email khớp

    if (!bookingId) {
      return res.status(400).json({ message: "Invalid booking id" });
    }

    const db = getDB();
    const [rows] = await db.query(
      "SELECT id, email, full_name, estimated_price, payment_status, service_type FROM bookings WHERE id = ?",
      [bookingId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const booking = rows[0];

    if (booking.payment_status === "paid") {
      return res
        .status(400)
        .json({ message: "This booking is already paid." });
    }

    const customerEmail = email || booking.email;

    const amountEuro = Number(booking.estimated_price) || 0;
    if (amountEuro <= 0) {
      return res
        .status(400)
        .json({ message: "Booking has no valid estimated price to pay." });
    }

    // amount in cents
    const amountCents = Math.round(amountEuro * 100);

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      customer_email: customerEmail,
      line_items: [
        {
          price_data: {
            currency: "eur",
            product_data: {
              name: `SiVous Clean – ${booking.service_type}`,
              description: `Booking #${booking.id}`,
            },
            unit_amount: amountCents,
          },
          quantity: 1,
        },
      ],
      metadata: {
        booking_id: booking.id,
      },
      success_url: `${FRONTEND_BASE_URL}/my-booking?id=${booking.id}&email=${encodeURIComponent(
        customerEmail
      )}&paid=1`,
      cancel_url: `${FRONTEND_BASE_URL}/my-booking?id=${booking.id}&email=${encodeURIComponent(
        customerEmail
      )}&cancelled_payment=1`,
    });

    return res.json({ url: session.url });
  } catch (err) {
    console.error("Error creating checkout session:", err);
    return res
      .status(500)
      .json({ message: "Failed to create payment session" });
  }
});
router.post("/:id/mark-paid", async (req, res) => {
  try {
    const bookingId = Number(req.params.id);
    const { email } = req.body || {};

    if (!bookingId || !email) {
      return res
        .status(400)
        .json({ message: "booking id and email are required" });
    }

    const db = getDB();

    // chỉ update nếu id & email khớp, để tránh đánh dấu nhầm
    const [result] = await db.query(
      `UPDATE bookings
       SET payment_status = 'paid',
           status = CASE
                      WHEN status = 'pending' THEN 'confirmed'
                      ELSE status
                    END
       WHERE id = ? AND email = ?`,
      [bookingId, email]
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ message: "Booking not found or email does not match" });
    }

    return res.json({ message: "Booking marked as paid" });
  } catch (err) {
    console.error("Error marking booking as paid:", err);
    return res
      .status(500)
      .json({ message: "Failed to mark booking as paid" });
  }
});
export default router;

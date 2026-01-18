import express from "express";
import { getDB } from "../db.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
const router = express.Router();

// GET /api/services
router.get("/", async (req, res) => {
  try {
    const db = getDB();
    const [rows] = await db.query(
      "SELECT id, name, description, base_price, price_unit, city FROM services WHERE is_active = 1 ORDER BY id ASC"
    );
    res.json(rows);
  } catch (err) {
    console.error("Error fetching services:", err);
    res.status(500).json({ message: "Failed to fetch services" });
  }
});

// POST /api/services (admin only)
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, description, base_price, price_unit, city } = req.body;

    if (!name || !base_price) {
      return res
        .status(400)
        .json({ message: "name and base_price are required" });
    }

    const db = getDB();
    const [result] = await db.query(
      `INSERT INTO services (name, description, base_price, price_unit, city)
       VALUES (?, ?, ?, ?, ?)`,
      [name, description || "", base_price, price_unit || "€/h", city || null]
    );

    res.status(201).json({ id: result.insertId, message: "Service created" });
  } catch (err) {
    console.error("Error creating service:", err);
    res.status(500).json({ message: "Failed to create service" });
  }
});

export default router;

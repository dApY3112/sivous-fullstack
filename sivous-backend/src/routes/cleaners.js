// src/routes/cleaners.js
import express from "express";
import { getDB } from "../db.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";

const router = express.Router();

/**
 * GET /api/cleaners
 * Admin only – list all active cleaners
 */
router.get("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const db = getDB();
    const [rows] = await db.query(
      `SELECT id, name, email, phone, city, notes, is_active, created_at
       FROM cleaners
       ORDER BY name ASC`
    );
    res.json(rows);
  } catch (err) {
    console.error("Error fetching cleaners:", err);
    res.status(500).json({ message: "Failed to fetch cleaners" });
  }
});

/**
 * POST /api/cleaners
 * Admin only – create cleaner
 */
router.post("/", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, email, phone, city, notes } = req.body || {};
    if (!name) {
      return res.status(400).json({ message: "name is required" });
    }

    const db = getDB();
    const [result] = await db.query(
      `INSERT INTO cleaners (name, email, phone, city, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [name, email || null, phone || null, city || null, notes || null]
    );

    res.status(201).json({
      id: result.insertId,
      message: "Cleaner created",
    });
  } catch (err) {
    console.error("Error creating cleaner:", err);
    res.status(500).json({ message: "Failed to create cleaner" });
  }
});

/**
 * PATCH /api/cleaners/:id
 * Admin only – update basic fields / activate / deactivate
 */
router.patch("/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const cleanerId = Number(req.params.id);
    const { name, email, phone, city, notes, is_active } = req.body || {};

    const db = getDB();

    const [result] = await db.query(
      `UPDATE cleaners
       SET name = COALESCE(?, name),
           email = COALESCE(?, email),
           phone = COALESCE(?, phone),
           city = COALESCE(?, city),
           notes = COALESCE(?, notes),
           is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [
        name || null,
        email || null,
        phone || null,
        city || null,
        notes || null,
        typeof is_active === "number" ? is_active : null,
        cleanerId,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Cleaner not found" });
    }

    res.json({ message: "Cleaner updated" });
  } catch (err) {
    console.error("Error updating cleaner:", err);
    res.status(500).json({ message: "Failed to update cleaner" });
  }
});

export default router;

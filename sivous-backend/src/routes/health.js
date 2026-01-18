import express from "express";
import { getDB } from "../db.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const db = getDB();
    await db.query("SELECT 1");
    res.json({ status: "ok", db: "connected" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "error", db: "disconnected" });
  }
});

export default router;

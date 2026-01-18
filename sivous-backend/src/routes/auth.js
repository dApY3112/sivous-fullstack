import express from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

const router = express.Router();

const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL = "7d";

function signAccessToken(payload) {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: ACCESS_TOKEN_TTL,
  });
}

function signRefreshToken(payload) {
  return jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: REFRESH_TOKEN_TTL,
  });
}

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (email !== config.admin.email || password !== config.admin.password) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const payload = { email, role: "admin" };

    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    return res.json({
      accessToken,
      refreshToken,
      user: payload,
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
});

// POST /api/auth/refresh
router.post("/refresh", async (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) {
    return res.status(400).json({ message: "refreshToken is required" });
  }

  try {
    const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
    const payload = {
      email: decoded.email,
      role: decoded.role,
    };
    const newAccessToken = signAccessToken(payload);
    return res.json({ accessToken: newAccessToken });
  } catch (err) {
    console.error("Refresh token error:", err.message);
    return res.status(401).json({ message: "Invalid or expired refresh token" });
  }
});

export default router;

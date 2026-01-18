import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { initDB } from "./db.js";
import { sanitizeBody } from "./middlewares/sanitize.js";
import authRouter from "./routes/auth.js";
import healthRouter from "./routes/health.js";
import servicesRouter from "./routes/services.js";
import bookingsRouter from "./routes/bookings.js";
import paymentsRouter from "./routes/payments.js";
import cleanersRouter from "./routes/cleaners.js";
import rateLimit from "express-rate-limit";

async function startServer() {
  try {
    await initDB();

    const app = express();

    // ✅ CORS đặt trước routes
app.use(
  cors({
    origin: config.corsOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], // ⬅ PATCH thêm vào đây
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

    // ❌ Đừng dùng app.options("*", cors()); với Express 5
    // app.options("*", cors());
  // 🔐 Global basic limiter – chống spam toàn hệ thống
    const globalLimiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 phút
      max: 100,                 // tối đa 100 request / 15 phút / IP
      standardHeaders: true,
      legacyHeaders: false,
    });

    app.use(globalLimiter);

    // 🎯 Limiter riêng cho login – siết chặt hơn nhiều
    const loginLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 5, // 5 lần login fail / 15 phút / IP
      message: {
        message:
          "Too many login attempts. Please try again in a few minutes.",
      },
    });
    app.use(express.json());
    app.use(sanitizeBody);

    // Routes
    app.use("/api/health", healthRouter);
    app.use("/api/services", servicesRouter);
    app.use("/api/bookings", bookingsRouter);
    app.use("/api/payments", paymentsRouter);
    app.use("/api/cleaners", cleanersRouter); 
    app.use("/api/auth/login", loginLimiter);
    app.use("/api/auth", authRouter);
    // 404
    app.use((req, res) => {
      res.status(404).json({ message: "Not found" });
    });

    app.listen(config.port, () => {
      console.log(`✅ Server listening on http://localhost:${config.port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
}

startServer();

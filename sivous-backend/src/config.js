import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  db: {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "sivous_db",
  },
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET || "dev_secret",
  tokenExpiresIn: process.env.TOKEN_EXPIRES_IN || "7d",

  email: {
    from: process.env.EMAIL_FROM || "SiVous Clean <no-reply@sivous.fi>",
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT
      ? Number(process.env.EMAIL_PORT)
      : 587,
    secure: process.env.EMAIL_SECURE === "true",
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    adminNotify: process.env.ADMIN_NOTIFY_EMAIL || process.env.EMAIL_USER,
  },
    stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || "",
    publicKey: process.env.STRIPE_PUBLIC_KEY || "",
    successUrl:
      process.env.STRIPE_SUCCESS_URL ||
      "http://localhost:5173/booking-success",
    cancelUrl:
      process.env.STRIPE_CANCEL_URL || "http://localhost:5173/booking",
  },
jwt: {
  secret: process.env.JWT_SECRET || "dev-secret",
  refreshSecret: process.env.JWT_REFRESH_SECRET || "dev-refresh-secret",
},
admin: {
  email: process.env.ADMIN_EMAIL || "admin@sivous.fi",
  password: process.env.ADMIN_PASSWORD || "Admin123!",
},

};

import bcrypt from "bcrypt";
import { initDB } from "./db.js";

async function seedAdmin() {
  const db = await initDB();

  const email = "admin@sivous.fi";
  const plainPassword = "Admin123!"; // sau này nhớ đổi

  const passwordHash = await bcrypt.hash(plainPassword, 10);

  const [rows] = await db.query("SELECT id FROM users WHERE email = ?", [
    email,
  ]);

  if (rows.length > 0) {
    console.log("Admin user already exists");
    process.exit(0);
  }

  await db.query(
    "INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'admin')",
    [email, passwordHash]
  );

  console.log("✅ Admin user created:");
  console.log("   email:", email);
  console.log("   password:", plainPassword);

  process.exit(0);
}

seedAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});

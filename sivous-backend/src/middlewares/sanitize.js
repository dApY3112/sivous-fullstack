// src/middlewares/sanitize.js
export function sanitizeBody(req, res, next) {
  if (req.body && typeof req.body === "object") {
    for (const [key, value] of Object.entries(req.body)) {
      if (typeof value === "string") {
        // trim & hạn chế length, tránh body quá dài
        let v = value.trim();
        if (v.length > 5000) {
          v = v.slice(0, 5000);
        }
        req.body[key] = v;
      }
    }
  }
  next();
}

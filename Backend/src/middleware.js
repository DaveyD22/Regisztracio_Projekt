const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "nagyon_titkos_kulcs_123";

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  // Formátum: "Bearer <token>"
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Nincs megadva érvényes token! Jelentkezz be." });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Érvénytelen vagy lejárt token!" });
  }
}

module.exports = { verifyToken };
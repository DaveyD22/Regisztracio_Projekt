const express = require("express");
const { eq } = require("drizzle-orm");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db/db");
const { users } = require("../db/schema");
const router = express.Router();

const JWT_SECRET = "nagyon_titkos_kulcs_123";

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email és jelszó megadása kötelező!" });
    }
    const foundUsers = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    const user = foundUsers[0];
    if (!user) {
      return res.status(401).json({ message: "Hibás email cím vagy jelszó!" });
    }
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({ message: "Hibás email cím vagy jelszó!" });
    }
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "24h" }
    );
    res.status(200).json({
      message: "Sikeres bejelentkezés!",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Bejelentkezési hiba:", error);
    res.status(500).json({ message: "Szerverhiba történt." });
  }
});

module.exports = router;
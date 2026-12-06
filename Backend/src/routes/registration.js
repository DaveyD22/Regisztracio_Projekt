const express = require("express");
const { eq, like, and, count, lt, gt} = require("drizzle-orm");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db/db");
const { users, lessons, bookings } = require("../db/schema");
const { verifyToken, verifyAdmin } = require("../middleware");
const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "nagyon_titkos_kulcs_123";



// Student account registration. New accounts always receive the USER role.
router.post("/register", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must contain at least 8 characters." });
    }

    const existing = await db.select({ id: users.id }).from(users)
      .where(eq(users.email, email)).limit(1);
    if (existing.length) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const inserted = await db.insert(users).values({
      name,
      email,
      password: hashedPassword,
      role: "USER",
    });
    const userId = Number(inserted.insertId ?? inserted[0]?.insertId);
    const token = jwt.sign(
      { userId, email, role: "USER" },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    return res.status(201).json({
      message: "Account created successfully.",
      token,
      user: { id: userId, name, email, role: "USER" },
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY" || error.cause?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    console.error("Registration error:", error);
    return res.status(500).json({ message: "Could not create the account." });
  }
});

// Return the current account and its latest role from the database.
router.get("/me", verifyToken, async (req, res) => {
  try {
    const rows = await db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role })
      .from(users)
      .where(eq(users.id, Number(req.user.userId)))
      .limit(1);

    if (!rows.length) return res.status(404).json({ message: "Account not found." });
    return res.status(200).json({ user: rows[0] });
  } catch (error) {
    console.error("Current-user lookup error:", error);
    return res.status(500).json({ message: "Could not load the current account." });
  }
});

//Bejelentkezes, Jelszo Hasheles es Titkositas (sokat szarakodtam vele)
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
    console.log("BELÉPŐ USER AZ ADATBÁZISBÓL:", user);

    const token = jwt.sign(
  { userId: user.id, email: user.email, role: user.role },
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
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Bejelentkezési hiba:", error);
    res.status(500).json({ message: "Szerverhiba történt." });
  }
});

router.post("/create", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { title, description, capacity, teacher_name, room_name } = req.body;
    const rawStart = req.body.start_time || req.body.startTime;
    const rawEnd = req.body.end_time || req.body.endTime;
    const startDate = new Date(rawStart);
    const endDate = new Date(rawEnd);

    if (!title || !description || !capacity || !teacher_name || !room_name) {
      return res.status(400).json({
        error: "Minden mező kitöltése kötelező!",
      });
    }

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
  return res.status(400).json({
    error: "Érvénytelen dátum!",
    receivedBody: req.body,
  });
}
    if (startDate >= endDate) {
      return res.status(400).json({
        error: "A kezdési időpontnak korábbinak kell lennie a befejezésnél!",
      });
    }
    const overlappingLessons = await db
      .select()
      .from(lessons)
      .where(
        and(
          eq(lessons.Room_name, room_name),
          lt(lessons.startTime, endDate),
          gt(lessons.endTime, startDate)
        )
      )
      .limit(1);

    if (overlappingLessons.length > 0) {
      return res.status(409).json({
        error: "Teremütközés! Ebben a teremben ebben az időpontban már van egy meghirdetett óra.",
        conflictWith: overlappingLessons[0],
      });
    }

        await db.insert(lessons).values({
            title,
            description,
            startTime: startDate,
            endTime: endDate,
            Teacher_name: req.body.teacher_name,
            Room_name: req.body.room_name,
            capacity
        });
        return res.status(201).json({ message: "Óra sikeresen létrehozva!" });
    }
    
    catch(err){
      console.error("Hiba az Óra létrehozása során:", err);
      return res.status(500).json({ error: err.message });
    }
})

router.get("/", async (req, res) => {
  try {
    const { search } = req.query;
    const results = search
      ? await db
          .select()
          .from(lessons)
          .where(like(lessons.title, `%${search}%`))
      : await db.select().from(lessons);

    return res.status(200).json(results);
  } catch (err) {
    console.error("Hiba az órák lekérdezése során:", err);
    return res.status(500).json({ error: "Szerverhiba történt." });
  }
});


router.post("/book", verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { lessonId } = req.body;

    if (!lessonId) {
      return res.status(400).json({ message: "Az óra azonosítója (lessonId) kötelező!" });
    }
    const foundLessons = await db
      .select()
      .from(lessons)
      .where(eq(lessons.id, Number(lessonId)))
      .limit(1);

    const lesson = foundLessons[0];
    if (!lesson) {
      return res.status(404).json({ message: "A megadott óra nem található!" });
    }
    const [{ bookedCount }] = await db
      .select({ bookedCount: count() })
      .from(bookings)
      .where(
        and(
          eq(bookings.lessonId, Number(lessonId)),
          eq(bookings.status, "CONFIRMED")
        )
      );

    if (bookedCount >= lesson.capacity) {
      return res.status(400).json({ message: "Sajnos ez az óra már megtelt!" });
    }
    await db.insert(bookings).values({
      userId: userId,
      lessonId: Number(lessonId),
      status: "CONFIRMED",
    });

    return res.status(201).json({ message: "Sikeres jelentkezés az órára!" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY" || err.cause?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Már jelentkeztél erre az órára!" });
    }

    console.error("Hiba a jelentkezés során:", err);
    return res.status(500).json({ message: "Szerverhiba történt." });
  }
});

router.delete("/book/:lessonId", verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const lessonId = Number(req.params.lessonId);

    if (!lessonId || isNaN(lessonId)) {
      return res.status(400).json({ message: "Érvénytelen óra azonosító!" });
    }
    const existingBooking = await db
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.userId, userId),
          eq(bookings.lessonId, lessonId)
        )
      )
      .limit(1);

    if (existingBooking.length === 0) {
      return res.status(404).json({ message: "Nincs jelentkezésed erre az órára!" });
    }
    await db
      .delete(bookings)
      .where(
        and(
          eq(bookings.userId, userId),
          eq(bookings.lessonId, lessonId)
        )
      );

    return res.status(200).json({ message: "Jelentkezés sikeresen lemondva!" });
  } catch (err) {
    console.error("Hiba a jelentkezés lemondása során:", err);
    return res.status(500).json({ message: "Szerverhiba történt." });
  }
});

router.get("/my-bookings", verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const myBookings = await db
      .select({
        bookingId: bookings.id,
        status: bookings.status,
        bookedAt: bookings.createdAt,
        lessonId: lessons.id,
        title: lessons.title,
        teacherName: lessons.Teacher_name,
        roomName: lessons.Room_name,
        description: lessons.description,
        startTime: lessons.startTime,
        endTime: lessons.endTime,
      })
      .from(bookings)
      .innerJoin(lessons, eq(bookings.lessonId, lessons.id))
      .where(eq(bookings.userId, userId));

    return res.status(200).json(myBookings);
  } catch (err) {
    console.error("Hiba a saját jelentkezések lekérdezése során:", err);
    return res.status(500).json({ message: "Szerverhiba történt." });
  }
});

router.delete("/delete-lesson/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const lessonId = Number(req.params.id);

    if (!lessonId || isNaN(lessonId)) {
      return res.status(400).json({ message: "Érvénytelen óra azonosító!" });
    }

    const existingLesson = await db
      .select()
      .from(lessons)
      .where(eq(lessons.id, lessonId))
      .limit(1);

    if (existingLesson.length === 0) {
      return res.status(404).json({ message: "A megadott óra nem található!" });
    }
    await db.delete(bookings).where(eq(bookings.lessonId, lessonId));
    await db.delete(lessons).where(eq(lessons.id, lessonId));

    return res.status(200).json({
      message: "Az óra és a hozzá tartozó összes jelentkezés sikeresen törölve!",
    });
  } catch (err) {
    console.error("Hiba az óra törlése során:", err);
    return res.status(500).json({ message: "Szerverhiba történt." });
  }
});

module.exports = router;
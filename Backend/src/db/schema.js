const { mysqlTable, int, varchar, datetime, timestamp, uniqueIndex } = require("drizzle-orm/mysql-core");

const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  role: varchar("role", { length: 20 }).default("USER").notNull(),
});

const lessons = mysqlTable("lessons", {
  id: int("id").primaryKey().autoincrement(),
  title: varchar("title", { length: 255 }).notNull(),
  Teacher_name: varchar("teacher_name", { length: 255 }).notNull(),
  Room_name: varchar("room_name", { length: 255 }).notNull(),
  description: varchar("description", { length: 255 }).notNull(),
  startTime: datetime("start_time").notNull(),
  endTime: datetime("end_time").notNull(),
  capacity: int("capacity").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

const bookings = mysqlTable(
  "bookings",
  {
    id: int("id").primaryKey().autoincrement(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: int("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    status: varchar("status", { length: 50 }).default("CONFIRMED").notNull(),
    createdAt: timestamp("created_at").defaultNow(),},
    (table) => ({
    userLessonUnique: uniqueIndex("user_lesson_unique").on(
      table.userId,
      table.lessonId
    ),
  })
);
module.exports = { users, lessons, bookings };
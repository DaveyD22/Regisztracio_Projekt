const { drizzle } = require("drizzle-orm/mysql2");
const mysql = require("mysql2/promise");
const schema = require("./schema");

// if (!DB_HOST || !DB_USER || !DB_NAME) {
//   console.warn(
//     "[WARN] Database configuration (DB_HOST, DB_USER, DB_NAME) is missing in environment variables. Please check your .env file."
//   );
// }

const poolConnection = mysql.createPool({
  host:"localhost",
  port:3306,
  user:"root",
  password:"",
  database: "registration",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

const db = drizzle(poolConnection, { schema, mode: "default" });

module.exports = db;

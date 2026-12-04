require("dotenv").config();

const express = require("express");
const RegistrationRouter = require("./routes/registration");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Routes
app.use("/api/registration", RegistrationRouter);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

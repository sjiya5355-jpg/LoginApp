const fs = require("fs");

// loads .env.development / .env.staging / .env.production (falls back to .env)
const envFile = `.env.${process.env.NODE_ENV || "development"}`;
require("dotenv").config({ path: fs.existsSync(envFile) ? envFile : ".env" });

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger");
const prisma = require("./config/prisma");
const requestLogger = require("./middleware/requestLogger");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// health check (no login needed)
app.get("/api/health", async (req, res) => {
  let database = "UP";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (err) {
    database = "DOWN";
  }

  res.status(database === "UP" ? 200 : 503).json({
    status: database === "UP" ? "UP" : "DEGRADED",
    database,
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { message: "Too many requests. Please try again later." },
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { message: "Too many login attempts. Please try again later." },
});

app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);
app.use("/api/v1/auth", authLimiter);

// all routes live in one router, mounted twice (versioning)
const api = express.Router();
api.use("/auth", require("./routes/auth"));
api.use("/users", require("./routes/user"));
api.use("/departments", require("./routes/departments"));
api.use("/skills", require("./routes/skills"));
api.use("/leaves", require("./routes/leaves"));
api.use("/employees", require("./routes/employees"));
api.use("/dashboard", require("./routes/dashboard"));
api.use("/reports", require("./routes/reports"));
api.use("/assets", require("./routes/assets"));
api.use("/notifications", require("./routes/notifications"));
api.use("/audit", require("./routes/audit"));

app.use("/api/v1", api); // new, versioned
app.use("/api", api); // old URLs keep working (backward compatible)

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// these two MUST stay last
app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  app.listen(process.env.PORT, () => {
    console.log(`Server running on ${process.env.PORT}`);
    require("./jobs").startJobs();
  });
}

module.exports = app;
const logger = require("../utils/logger");

// when no route matches
const notFound = (req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// one place that handles every error
const errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message || "Server error";

  // Prisma (database) errors
  if (err.code === "P2002") {
    status = 409;
    message = "This record already exists";
  } else if (err.code === "P2025") {
    status = 404;
    message = "Record not found";
  } else if (err.code === "P2003") {
    status = 400;
    message = "This record is used somewhere else";
  }

  logger.error(`${req.method} ${req.originalUrl} -> ${status} ${err.message}`);

  res.status(status).json({
    message: status === 500 ? "Server error" : message,
  });
};

module.exports = { notFound, errorHandler };
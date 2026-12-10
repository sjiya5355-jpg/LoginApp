// an error with a status code (404, 422...) that errorHandler understands
class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

module.exports = AppError;
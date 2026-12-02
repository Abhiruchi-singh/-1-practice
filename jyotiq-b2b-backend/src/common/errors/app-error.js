class AppError extends Error {
  constructor(message, statusCode = 400, responseCode = '01') {
    super(message);
    this.statusCode = statusCode;
    this.responseCode = responseCode;
  }
}

module.exports = AppError;
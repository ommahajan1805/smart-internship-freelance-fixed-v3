function errorHandler(err, req, res, next) {
  console.error(err);
  if (res.headersSent) return next(err);

  if (err.name === "CastError") {
    return res.status(400).json({ error: "INVALID_ID", message: "Invalid identifier." });
  }

  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    error: status === 500 ? "INTERNAL_SERVER_ERROR" : err.code || "ERROR",
    message: status === 500 ? "Something went wrong." : err.message,
  });
}

module.exports = { errorHandler };


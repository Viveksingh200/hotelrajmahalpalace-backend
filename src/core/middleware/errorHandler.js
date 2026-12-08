import { AppError } from "../errors/AppError.js";

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  // Handle Mongoose duplicate key error cleanly
  if (err?.code === 11000) {
    const duplicateKey = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${duplicateKey}`,
      errors: { [duplicateKey]: `${duplicateKey} already exists` },
    });
  }

  // Handle Mongoose invalid ObjectId / Validation errors
  if (err?.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid identifier format for ${err.path}`,
    });
  }

  if (err?.name === "ValidationError" && err.errors) {
    const mapped = {};
    for (const [key, detail] of Object.entries(err.errors)) {
      mapped[key] = detail.message;
    }
    return res.status(400).json({
      success: false,
      message: Object.values(mapped)[0] || "Database validation failed",
      errors: mapped,
    });
  }

  const statusCode = err?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err?.message || "Internal server error",
  });
}

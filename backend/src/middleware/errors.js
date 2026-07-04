import { ApiError } from "../utils/http.js";

export function notFound(req, _res, next) {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found`));
}

export function errorHandler(error, _req, res, _next) {
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "The uploaded file exceeds the configured size limit" });
  }
  if (error.name === "MulterError") {
    return res.status(400).json({ message: error.message });
  }
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ message: "A record with that value already exists" });
  }
  if (error.code === "ER_ROW_IS_REFERENCED_2") {
    return res.status(409).json({
      message: "This user cannot be deleted because related LMS records still reference the account",
    });
  }
  if (error.name === "ZodError") {
    return res.status(422).json({
      message: "Validation failed",
      errors: error.issues.map(({ path, message }) => ({ field: path.join("."), message })),
    });
  }
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      message: "Request body contains invalid JSON",
      request_id: _req.requestId,
    });
  }
  if (["ER_DATA_TOO_LONG", "ER_WARN_DATA_OUT_OF_RANGE", "ER_CHECK_CONSTRAINT_VIOLATED"]
    .includes(error.code)) {
    return res.status(422).json({
      message: "One or more values are outside the accepted range",
      request_id: _req.requestId,
    });
  }
  const status = error.status || 500;
  if (status === 500) console.error(error);
  return res.status(status).json({
    message: status === 500 ? "An unexpected server error occurred" : error.message,
    request_id: _req.requestId,
    ...(error.details ? { details: error.details } : {}),
  });
}

import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { query } from "../config/db.js";
import { ApiError, asyncHandler } from "../utils/http.js";

export const protect = asyncHandler(async (req, _res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required");
  }

  const token = authorization.slice(7).trim();
  if (!token) throw new ApiError(401, "Authentication required");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, {
      issuer: "learnai-api",
      audience: "learnai-client",
    });
  } catch (error) {
    const message = error.name === "TokenExpiredError"
      ? "Authentication token has expired"
      : "Authentication token is invalid";
    throw new ApiError(401, message);
  }

  const [user] = await query(
    `SELECT id, name, email, role, status, avatar_url
     FROM users WHERE id = :id LIMIT 1`,
    { id: payload.sub },
  );
  if (!user) throw new ApiError(401, "The account for this token no longer exists");
  if (user.status === "inactive") throw new ApiError(403, "This account is inactive");
  if (user.status === "blocked") throw new ApiError(403, "This account is blocked");

  req.user = user;
  next();
});

/**
 * Restricts a route to the supplied roles. Super administrators always pass
 * role checks; business-level ownership checks still apply in controllers.
 */
export const allowRoles = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new ApiError(401, "Authentication required"));
  if (req.user.role === "super_admin" || roles.includes(req.user.role)) return next();
  return next(new ApiError(403, "You do not have permission to perform this action"));
};

// Descriptive aliases for modules that prefer authentication/authorization terms.
export const authenticate = protect;
export const authorize = allowRoles;

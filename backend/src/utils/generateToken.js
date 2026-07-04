import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

/**
 * Creates a signed access token containing only stable authorization claims.
 * Current user status and role are loaded from MySQL on every protected request.
 */
export function generateToken(user) {
  return jwt.sign(
    { sub: String(user.id), role: user.role },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
      issuer: "learnai-api",
      audience: "learnai-client",
    },
  );
}

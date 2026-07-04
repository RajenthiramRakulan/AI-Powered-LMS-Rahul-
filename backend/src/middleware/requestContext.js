import { randomUUID } from "node:crypto";
import { query } from "../config/db.js";

const mutatingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function requestContext(req, res, next) {
  req.requestId = req.headers["x-request-id"]?.slice(0, 100) || randomUUID();
  res.setHeader("X-Request-ID", req.requestId);
  next();
}

export function activityLogger(req, res, next) {
  if (!mutatingMethods.has(req.method)) return next();

  res.on("finish", () => {
    if (res.statusCode >= 400) return;
    const route = `${req.baseUrl}${req.route?.path || req.path}`.slice(0, 300);
    const action = `${req.method.toLowerCase()}.${route
      .replace(/[:/]+/g, ".")
      .replace(/^\.+|\.+$/g, "")}`.slice(0, 100);
    const entityType = route.split("/").filter(Boolean).at(1)?.slice(0, 100) || null;

    void query(
      `INSERT INTO activity_logs
       (user_id, action, entity_type, description, metadata, ip_address, user_agent)
       VALUES
       (:userId, :action, :entityType, :description, CAST(:metadata AS JSON),
        :ipAddress, :userAgent)`,
      {
        userId: req.user?.id || null,
        action,
        entityType,
        description: `${req.method} ${route}`.slice(0, 500),
        metadata: JSON.stringify({
          method: req.method,
          path: req.originalUrl.split("?")[0],
          status: res.statusCode,
          request_id: req.requestId,
        }),
        ipAddress: req.ip?.slice(0, 45) || null,
        userAgent: req.headers["user-agent"]?.slice(0, 500) || null,
      },
    ).catch((error) => {
      if (process.env.NODE_ENV !== "test") {
        console.error("Unable to record activity log:", error.message);
      }
    });
  });

  next();
}

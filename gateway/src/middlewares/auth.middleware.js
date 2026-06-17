import jwt from "jsonwebtoken";

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      code: "TOKEN_REQUIRED",
      error: "Authentication token is required.",
    });
  }

  const token = authHeader.split(" ")[1];
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      code: "INTERNAL_SERVER_ERROR",
      error: "Internal configuration error.",
    });
  }

  try {
    req.user = jwt.verify(token, secret);
    return next();
  } catch {
    return res.status(401).json({
      code: "INVALID_TOKEN",
      error: "Invalid or expired token.",
    });
  }
}

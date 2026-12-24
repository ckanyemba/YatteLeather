import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const COOKIE_NAME = "yl_token";

export function cookieOptions() {
  const prod = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    // Client (Vercel) and API live on different domains in production,
    // so the cookie must be cross-site.
    secure: prod,
    sameSite: prod ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function readUserId(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET).sub;
  } catch {
    return null;
  }
}

/**
 * Reads the JWT from an Authorization: Bearer header or the cookie. If one is stale, the other is still tried.
 * Only a bad session gives 401. Database errors go to the error handler, so clients don't sign the user out.
 */
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization;
    const tokens = [header?.startsWith("Bearer ") ? header.slice(7) : null, req.cookies?.[COOKIE_NAME]].filter(Boolean);
    if (!tokens.length) return res.status(401).json({ message: "Not authenticated" });

    for (const token of tokens) {
      const id = readUserId(token);
      const user = id && (await User.findById(id));
      if (user) {
        req.user = user;
        return next();
      }
    }
    res.status(401).json({ message: "Invalid or expired session" });
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Admin only" });
  next();
}

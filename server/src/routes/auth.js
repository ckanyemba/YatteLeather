import { Router } from "express";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import { COOKIE_NAME, cookieOptions, requireAuth, signToken } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";

const router = Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const adminEmails = () =>
  (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, avatar: u.avatar, role: u.role });

/**
 * POST /api/auth/google  { credential }
 * The client obtains a Google ID token (Google Identity Services) and sends it here.
 * We verify it, upsert the user and set a session cookie.
 */
router.post(
  "/google",
  asyncHandler(async (req, res) => {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ message: "Missing Google credential" });

    const ticket = await googleClient
      .verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID })
      .catch(() => null);
    const payload = ticket?.getPayload();
    if (!payload?.email_verified) return res.status(401).json({ message: "Google sign-in failed" });

    const email = payload.email.toLowerCase();
    const role = adminEmails().includes(email) ? "admin" : undefined;

    const user = await User.findOneAndUpdate(
      { googleId: payload.sub },
      {
        $set: { email, name: payload.name || email, avatar: payload.picture, ...(role && { role }) },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    const token = signToken(user);
    res.cookie(COOKIE_NAME, token, cookieOptions());
    res.json({ user: publicUser(user), token });
  })
);

router.get("/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

router.post("/logout", (req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
  res.json({ ok: true });
});

export default router;

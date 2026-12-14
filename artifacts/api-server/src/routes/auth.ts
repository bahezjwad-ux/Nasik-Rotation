import { Router } from "express";
import bcrypt from "bcrypt";

const router = Router();

// POST /api/auth/admin
router.post("/auth/admin", async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: "وشەی نهێنی داواکراوە" });
    }

    const adminHash = process.env.ADMIN_PASSWORD_HASH;
    if (!adminHash) {
      return res.status(500).json({ error: "تنظیمات ئەدمین نەدۆزرایەوە" });
    }

    const valid = await bcrypt.compare(String(password), adminHash);

    if (!valid) {
      return res.status(401).json({ error: "وشەی نهێنی هەڵەیە. تکایە دووبارە هەوڵبدەوە" });
    }

    return res.json({ success: true, isAdmin: true });
  } catch (err) {
    req.log.error({ err }, "Admin auth failed");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

export default router;

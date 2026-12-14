import { Router } from "express";
import bcrypt from "bcrypt";
import { computeCurrentRotation, computeSchedule } from "../lib/rotation";
import { supabase } from "../lib/supabase";

const router = Router();

type RotationSettingsRow = {
  start_date: string;
  turn_duration_days: number;
  member_order: string[] | string;
  updated_at: string;
};

type RotationHistoryRow = {
  id: number;
  member: string;
  start_date: string;
  end_date: string;
  notes: string | null;
  created_at: string;
};

function parseMembers(raw: RotationSettingsRow["member_order"]): string[] {
  if (Array.isArray(raw)) return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function getLatestSettings(): Promise<RotationSettingsRow | null> {
  const { data, error } = await supabase
    .from("rotation_settings")
    .select("start_date, turn_duration_days, member_order, updated_at")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as RotationSettingsRow | null;
}

// GET /api/rotation/current
router.get("/rotation/current", async (req, res) => {
  try {
    const settings = await getLatestSettings();

    if (!settings) {
      return res.status(404).json({ error: "تنظیمات نۆرە نەدۆزرایەوە" });
    }

    const memberOrder = parseMembers(settings.member_order);
    const state = computeCurrentRotation(
      settings.start_date,
      settings.turn_duration_days,
      memberOrder,
    );

    return res.json(state);
  } catch (err) {
    req.log.error({ err }, "Failed to get current rotation");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

// GET /api/rotation/schedule
router.get("/rotation/schedule", async (req, res) => {
  try {
    const count = Math.min(Number(req.query.count) || 10, 50);

    const settings = await getLatestSettings();

    if (!settings) {
      return res.status(404).json({ error: "تنظیمات نۆرە نەدۆزرایەوە" });
    }

    const memberOrder = parseMembers(settings.member_order);
    const schedule = computeSchedule(
      settings.start_date,
      settings.turn_duration_days,
      memberOrder,
      count,
    );

    return res.json(schedule);
  } catch (err) {
    req.log.error({ err }, "Failed to get schedule");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

// GET /api/rotation/settings
router.get("/rotation/settings", async (req, res) => {
  try {
    const settings = await getLatestSettings();

    if (!settings) {
      return res.status(404).json({ error: "تنظیمات نەدۆزرایەوە" });
    }

    return res.json({
      startDate: settings.start_date,
      turnDurationDays: settings.turn_duration_days,
      memberOrder: parseMembers(settings.member_order),
      updatedAt: settings.updated_at,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get settings");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

// PUT /api/rotation/settings
router.put("/rotation/settings", async (req, res) => {
  try {
    const { startDate, turnDurationDays, memberOrder, adminPassword } = req.body;

    if (!adminPassword) {
      return res.status(401).json({ error: "نەتوانرا تایبەتمەندی بکرێت. وشەی نهێنی داواکراوە" });
    }

    // Verify admin password
    const adminEnvHash = process.env.ADMIN_PASSWORD_HASH;
    if (!adminEnvHash) {
      return res.status(500).json({ error: "تنظیمات ئەدمین نەدۆزرایەوە" });
    }

    const valid = await bcrypt.compare(String(adminPassword), adminEnvHash);
    if (!valid) {
      return res.status(401).json({ error: "وشەی نهێنی هەڵەیە" });
    }

    if (!startDate || !turnDurationDays || !Array.isArray(memberOrder) || memberOrder.length === 0) {
      return res.status(400).json({ error: "داتاکان تەواو نییە" });
    }

    const { data: updated, error: updateError } = await supabase
      .from("rotation_settings")
      .insert({
        start_date: startDate,
        turn_duration_days: Number(turnDurationDays),
        member_order: memberOrder,
      })
      .select("start_date, turn_duration_days, member_order, updated_at")
      .single();

    if (updateError) throw updateError;

    return res.json({
      startDate: updated.start_date,
      turnDurationDays: updated.turn_duration_days,
      memberOrder: parseMembers(updated.member_order),
      updatedAt: updated.updated_at,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update settings");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

// GET /api/rotation/history
router.get("/rotation/history", async (req, res) => {
  try {
    const { data: history, error } = await supabase
      .from("rotation_history")
      .select("id, member, start_date, end_date, notes, created_at")
      .order("start_date", { ascending: false })
      .limit(50);

    if (error) throw error;

    return res.json(
      (history as RotationHistoryRow[]).map((h) => ({
        id: h.id,
        member: h.member,
        startDate: h.start_date,
        endDate: h.end_date,
        notes: h.notes,
        createdAt: h.created_at,
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get history");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

export default router;

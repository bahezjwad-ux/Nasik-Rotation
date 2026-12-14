import { Router } from "express";
import { timingSafeEqual } from "node:crypto";
import { computeCurrentRotation, computeSchedule } from "../lib/rotation";
import { supabase } from "../lib/supabase";

const router = Router();

type BaharSettingsRow = {
  start_date: string;
  turn_duration_days: number;
  member_order: string[] | string;
  care_recipient: string;
  updated_at: string;
};

function parseMemberOrder(value: BaharSettingsRow["member_order"]): string[] {
  if (Array.isArray(value)) return value;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.every((member) => typeof member === "string")
      ? parsed
      : [];
  } catch {
    return [];
  }
}

async function getLatestSettings(): Promise<BaharSettingsRow | null> {
  const { data, error } = await supabase
    .from("bahar_rotation_settings")
    .select("start_date, turn_duration_days, member_order, care_recipient, updated_at")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as BaharSettingsRow | null;
}

function toClientSettings(row: BaharSettingsRow) {
  return {
    startDate: row.start_date,
    turnDurationDays: row.turn_duration_days,
    memberOrder: parseMemberOrder(row.member_order),
    careRecipient: row.care_recipient,
    updatedAt: row.updated_at,
  };
}

function verifyBaharPassword(password: unknown): boolean {
  const expected = process.env.BAHAR_ADMIN_PASSWORD;
  if (typeof password !== "string" || !expected) return false;
  const suppliedBuffer = Buffer.from(password);
  const expectedBuffer = Buffer.from(expected);
  return suppliedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(suppliedBuffer, expectedBuffer);
}

function hasDistinctBaharAdminPassword(): boolean {
  const sectionPassword = process.env.BAHAR_ADMIN_PASSWORD;
  const adminPassword = process.env.BAHAR_ADMIN_ONLY_PASSWORD;
  return Boolean(sectionPassword && adminPassword && sectionPassword !== adminPassword);
}

function verifyBaharAdminPassword(password: unknown): boolean {
  const expected = process.env.BAHAR_ADMIN_ONLY_PASSWORD;
  if (
    typeof password !== "string" ||
    !expected ||
    !hasDistinctBaharAdminPassword()
  ) {
    return false;
  }
  const suppliedBuffer = Buffer.from(password);
  const expectedBuffer = Buffer.from(expected);
  return suppliedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(suppliedBuffer, expectedBuffer);
}

router.post("/auth/bahar", (req, res) => {
  if (!process.env.BAHAR_ADMIN_PASSWORD) {
    return res.status(503).json({ error: "پاسوۆردی بەهار هێشتا ڕێکنەخراوە" });
  }
  if (!verifyBaharPassword(req.body?.password)) {
    return res.status(401).json({ error: "وشەی نهێنی بەهار هەڵەیە" });
  }
  return res.json({ success: true });
});

router.post("/auth/bahar/admin", (req, res) => {
  if (!hasDistinctBaharAdminPassword()) {
    return res.status(503).json({
      error: "پاسوۆردی تایبەتی بەڕێوەبەری بەهار ڕێکنەخراوە یان لە پاسوۆردی بەشەکە جیاواز نییە",
    });
  }
  if (!verifyBaharAdminPassword(req.body?.password)) {
    return res.status(401).json({ error: "پاسوۆردی بەڕێوەبەری بەهار هەڵەیە" });
  }
  return res.json({ success: true, isAdmin: true });
});

router.get("/bahar/rotation/settings", async (req, res) => {
  try {
    const settings = await getLatestSettings();
    if (!settings) return res.status(404).json({ error: "ڕێکخستنی بەهار نەدۆزرایەوە" });
    return res.json(toClientSettings(settings));
  } catch (err) {
    req.log.error({ err }, "Failed to get Bahar rotation settings");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

router.get("/bahar/rotation/current", async (req, res) => {
  try {
    const settings = await getLatestSettings();
    if (!settings) return res.status(404).json({ error: "ڕێکخستنی بەهار نەدۆزرایەوە" });
    const memberOrder = parseMemberOrder(settings.member_order);
    if (memberOrder.length === 0 || settings.turn_duration_days < 1) {
      return res.status(500).json({ error: "ڕێکخستنی نۆرەی بەهار نادروستە" });
    }
    return res.json({
      ...computeCurrentRotation(
        settings.start_date,
        settings.turn_duration_days,
        memberOrder,
      ),
      careRecipient: settings.care_recipient,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get current Bahar rotation");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

router.get("/bahar/rotation/schedule", async (req, res) => {
  try {
    const count = Math.max(1, Math.min(Number(req.query.count) || 5, 50));
    const settings = await getLatestSettings();
    if (!settings) return res.status(404).json({ error: "ڕێکخستنی بەهار نەدۆزرایەوە" });
    const memberOrder = parseMemberOrder(settings.member_order);
    if (memberOrder.length === 0 || settings.turn_duration_days < 1) {
      return res.status(500).json({ error: "ڕێکخستنی نۆرەی بەهار نادروستە" });
    }
    return res.json(
      computeSchedule(
        settings.start_date,
        settings.turn_duration_days,
        memberOrder,
        count,
      ),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get Bahar rotation schedule");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

router.put("/bahar/rotation/settings", async (req, res) => {
  const { startDate, turnDurationDays, memberOrder, careRecipient, password } =
    req.body ?? {};

  if (!hasDistinctBaharAdminPassword()) {
    return res.status(503).json({
      error: "پاسوۆردی تایبەتی بەڕێوەبەری بەهار ڕێکنەخراوە یان لە پاسوۆردی بەشەکە جیاواز نییە",
    });
  }
  if (!verifyBaharAdminPassword(password)) {
    return res.status(401).json({ error: "پاسوۆردی بەڕێوەبەری بەهار هەڵەیە" });
  }

  const members = Array.isArray(memberOrder)
    ? memberOrder.map((name: unknown) => typeof name === "string" ? name.trim() : "")
    : [];
  const duration = Number(turnDurationDays);
  if (
    typeof startDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
    !Number.isInteger(duration) ||
    duration < 1 ||
    duration > 365 ||
    members.length < 1 ||
    members.length > 30 ||
    members.some((name: string) => !name) ||
    new Set(members).size !== members.length ||
    typeof careRecipient !== "string" ||
    !careRecipient.trim()
  ) {
    return res.status(400).json({ error: "زانیارییەکانی ڕێکخستن تەواو یان دروست نین" });
  }

  try {
    const { data, error } = await supabase
      .from("bahar_rotation_settings")
      .insert({
        start_date: startDate,
        turn_duration_days: duration,
        member_order: members,
        care_recipient: careRecipient.trim(),
      })
      .select("start_date, turn_duration_days, member_order, care_recipient, updated_at")
      .single();

    if (error) throw error;
    return res.json(toClientSettings(data as BaharSettingsRow));
  } catch (err) {
    req.log.error({ err }, "Failed to update Bahar rotation settings");
    return res.status(500).json({ error: "هەڵەی سێرڤەر" });
  }
});

export default router;
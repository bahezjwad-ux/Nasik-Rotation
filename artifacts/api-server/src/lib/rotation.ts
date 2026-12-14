/**
 * Pure rotation computation logic.
 * Given settings, computes the current rotation state deterministically.
 */

export interface RotationState {
  currentMember: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  daysRemaining: number;
  daysElapsed: number;
  nextMember: string;
  turnDurationDays: number;
  memberOrder: string[];
}

export interface RotationSlot {
  member: string;
  startDate: string;
  endDate: string;
  turnIndex: number;
}

/** Parse YYYY-MM-DD to a Date at midnight UTC */
export function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/** Format a Date to YYYY-MM-DD */
export function formatDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Add N days to a date */
function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

/** Compute days between two dates (a - b) */
function daysBetween(a: Date, b: Date): number {
  return Math.floor((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeCurrentRotation(
  startDateStr: string,
  turnDurationDays: number,
  memberOrder: string[],
): RotationState {
  const startDate = parseDate(startDateStr);
  const today = new Date(Date.UTC(
    new Date().getUTCFullYear(),
    new Date().getUTCMonth(),
    new Date().getUTCDate(),
  ));

  let daysFromStart = daysBetween(today, startDate);

  // If today is before the start date, treat as day 0
  if (daysFromStart < 0) daysFromStart = 0;

  const totalTurnIndex = Math.floor(daysFromStart / turnDurationDays);
  const memberIndex = totalTurnIndex % memberOrder.length;
  const nextMemberIndex = (memberIndex + 1) % memberOrder.length;

  const daysElapsed = daysFromStart % turnDurationDays;
  const daysRemaining = turnDurationDays - daysElapsed;

  const turnStartDate = addDays(startDate, totalTurnIndex * turnDurationDays);
  const turnEndDate = addDays(turnStartDate, turnDurationDays - 1);

  return {
    currentMember: memberOrder[memberIndex],
    startDate: formatDate(turnStartDate),
    endDate: formatDate(turnEndDate),
    daysRemaining,
    daysElapsed,
    nextMember: memberOrder[nextMemberIndex],
    turnDurationDays,
    memberOrder,
  };
}

export function computeSchedule(
  startDateStr: string,
  turnDurationDays: number,
  memberOrder: string[],
  count: number,
): RotationSlot[] {
  const startDate = parseDate(startDateStr);
  const today = new Date(Date.UTC(
    new Date().getUTCFullYear(),
    new Date().getUTCMonth(),
    new Date().getUTCDate(),
  ));

  let daysFromStart = daysBetween(today, startDate);
  if (daysFromStart < 0) daysFromStart = 0;

  const currentTurnIndex = Math.floor(daysFromStart / turnDurationDays);

  const slots: RotationSlot[] = [];
  for (let i = 0; i < count; i++) {
    const turnIndex = currentTurnIndex + i;
    const memberIndex = turnIndex % memberOrder.length;
    const turnStartDate = addDays(startDate, turnIndex * turnDurationDays);
    const turnEndDate = addDays(turnStartDate, turnDurationDays - 1);

    slots.push({
      member: memberOrder[memberIndex],
      startDate: formatDate(turnStartDate),
      endDate: formatDate(turnEndDate),
      turnIndex: turnIndex % memberOrder.length,
    });
  }

  return slots;
}

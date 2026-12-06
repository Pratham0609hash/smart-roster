import { DAYS, type Shift } from "@/lib/types";

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
}

export function shiftDurationMinutes(shift: Pick<Shift, "start" | "end">): number {
  return Math.max(0, toMinutes(shift.end) - toMinutes(shift.start));
}

export function shiftsOverlap(a: Shift, b: Shift): boolean {
  if (a.day !== b.day) return false;
  return toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end);
}

export function compareShifts(a: Shift, b: Shift): number {
  const byDay = DAYS.indexOf(a.day) - DAYS.indexOf(b.day);
  if (byDay !== 0) return byDay;
  const byStart = a.start.localeCompare(b.start);
  if (byStart !== 0) return byStart;
  return a.id.localeCompare(b.id);
}

export function formatHours(minutes: number): string {
  const hours = minutes / 60;
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1);
}

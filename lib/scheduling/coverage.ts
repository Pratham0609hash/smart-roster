import type { Config, Process } from "../types";
import { weekday } from "./dates";

export function holidaySet(config: Config): Set<string> {
  return new Set(config.holidays.map((holiday) => holiday.date));
}

export function isOperating(process: Process, date: string, holidays: Set<string>): boolean {
  if (process.calendarType === "ALL_365") return true;
  if (process.calendarType === "ALL_EXCEPT_PH") return !holidays.has(date);
  return weekday(date) !== 6 && !holidays.has(date); // 6 = Sunday
}

export function requiredCoverage(process: Process, date: string, holidays: Set<string>): number {
  if (!isOperating(process, date, holidays)) return 0;
  return process.coverageByWeekday?.[weekday(date)] ?? process.minCoverage;
}

export function staffByProcess(config: Config): Map<string, string[]> {
  const result = new Map<string, string[]>();
  for (const process of config.processes) result.set(process.id, []);
  for (const assignment of config.assignments) {
    const list = result.get(assignment.processId);
    if (list) list.push(assignment.employeeId);
  }
  return result;
}

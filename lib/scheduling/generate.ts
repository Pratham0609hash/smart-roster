import type { Config, Roster, RosterCell, Issue } from "../types";
import { cellKey, daysInMonth, weekday, weekStart } from "./dates";
import { holidaySet, isOperating, staffByProcess, requiredCoverage } from "./coverage";
import { validateRoster } from "./validate";

export type GenerateResult = { roster: Roster; issues: Issue[] };

export function generateRoster(config: Config, month: string, lockedCells: Record<string, RosterCell> = {}): GenerateResult {
  const roster: Roster = {};
  const days = daysInMonth(month);
  const holidays = holidaySet(config);
  const staff = staffByProcess(config);

  for (const employee of config.employees) {
    for (const date of days) {
      const key = cellKey(employee.id, date);
      const locked = lockedCells[key];
      if (locked) {
        roster[key] = { ...locked, employeeId: employee.id, date, locked: true };
        continue;
      }
      const processIds = Array.from(staff.entries()).filter(([, ids]) => ids.includes(employee.id)).map(([id]) => id);
      const operates = processIds.some((id) => {
        const process = config.processes.find((p) => p.id === id);
        return process ? isOperating(process, date, holidays) : false;
      });
      roster[key] = {
        employeeId: employee.id, date,
        status: processIds.length === 0
          ? (holidays.has(date) ? "PH" : "WO")
          : (operates ? "WORK" : "WO"),
        locked: false,
      };
    }
  }

  // Approved leaves/compoffs are always locked and override ordinary generation.
  for (const leave of config.leaves) {
    if (leave.status !== "APPROVED") continue;
    if (!days.includes(leave.date)) continue;
    const key = cellKey(leave.employeeId, leave.date);
    roster[key] = { employeeId: leave.employeeId, date: leave.date, status: leave.type, locked: true };
  }

  // Create one safe weekly off per full week, while respecting locked cells.
  const starts = Array.from(new Set(days.map((d) => weekStart(d)))).sort();
  const backups = (employeeId: string) => {
    const processIds = config.assignments.filter((a) => a.employeeId === employeeId).map((a) => a.processId);
    return processIds.reduce((sum, pid) => sum + (staff.get(pid)?.length ?? 0), 0);
  };

  for (const start of starts) {
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(`${start}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10);
    }).filter((d) => days.includes(d));
    if (week.length !== 7) continue;

    const employees = [...config.employees].sort((a, b) => backups(a.id) - backups(b.id));
    for (const employee of employees) {
      const weekHasOff = week.some((d) => roster[cellKey(employee.id, d)]?.status !== "WORK");
      let run = 0;
      for (const date of days.slice(0, days.indexOf(week[0]))) {
        run = roster[cellKey(employee.id, date)]?.status === "WORK" ? run + 1 : 0;
      }
      const wouldExceed = run >= 6;
      if (weekHasOff && !wouldExceed) continue;

      const scoreCell = (a: string, b: string): number => {
        const score = (date: string) => {
          let value = 0;
          const wd = weekday(date);
          if (employee.preferredOffDays?.includes(wd)) value += 8;
          const offsThatDay = config.employees.filter((e) => roster[cellKey(e.id, date)]?.status !== "WORK").length;
          value -= offsThatDay * 2;
          for (const process of config.processes) {
            const assignees = staff.get(process.id) ?? [];
            if (!assignees.includes(employee.id)) continue;
            const required = requiredCoverage(process, date, holidays);
            if (required === 0) continue;
            const work = assignees.filter((id) => roster[cellKey(id, date)]?.status === "WORK").length;
            const missing = Math.max(0, required - (work - 1));
            value -= missing * 100;
          }
          value += assigneesSpare(employee.id, date);
          return value;
        };
        return score(b) - score(a);
      };

      const candidates = week.filter((date) => {
        const cell = roster[cellKey(employee.id, date)];
        return cell && cell.status === "WORK" && !cell.locked;
      });
      candidates.sort((a, b) => scoreCell(a, b));

      for (const date of candidates) {
        if (roster[cellKey(employee.id, date)]?.status !== "WORK") continue;
        roster[cellKey(employee.id, date)] = { employeeId: employee.id, date, status: "WO", locked: false };
        break;
      }
    }
  }

  function assigneesSpare(employeeId: string, date: string): number {
    let spare = 0;
    for (const process of config.processes) {
      const assignees = staff.get(process.id) ?? [];
      if (!assignees.includes(employeeId)) continue;
      const required = requiredCoverage(process, date, holidays);
      const work = assignees.filter((id) => roster[cellKey(id, date)]?.status === "WORK" ).length;
      spare += Math.max(0, work - required);
    }
    return spare;
  }

  // Final repair: scan every 7-consecutive-day window, including partial first/last weeks.
  // A rest on the day before the month is assumed, so only windows wholly in the month matter.
  for (const employee of [...config.employees].sort((a, b) => backups(a.id) - backups(b.id))) {
    for (;;) {
      let window: string[] | undefined;
      for (let start = 0; start + 7 <= days.length; start++) {
        const candidateWindow = days.slice(start, start + 7);
        if (candidateWindow.every((date) => roster[cellKey(employee.id, date)]?.status === "WORK")) {
          window = candidateWindow;
          break;
        }
      }
      if (!window) break;

      const candidates = window.filter((date) => {
        const cell = roster[cellKey(employee.id, date)];
        return cell?.status === "WORK" && !cell.locked;
      });
      if (candidates.length === 0) break;

      candidates.sort((a, b) => {
        const score = (date: string) => {
          let value = 0;
          if (employee.preferredOffDays?.includes(weekday(date))) value += 8;
          const offsThatDay = config.employees.filter((e) => roster[cellKey(e.id, date)]?.status !== "WORK").length;
          value -= offsThatDay * 2;
          for (const process of config.processes) {
            const assignees = staff.get(process.id) ?? [];
            if (!assignees.includes(employee.id)) continue;
            const required = requiredCoverage(process, date, holidays);
            if (required === 0) continue;
            const work = assignees.filter((id) => roster[cellKey(id, date)]?.status === "WORK").length;
            const missing = Math.max(0, required - (work - 1));
            value -= missing * 100;
          }
          value += assigneesSpare(employee.id, date);
          return value;
        };
        return score(b) - score(a);
      });

      const date = candidates[0];
      roster[cellKey(employee.id, date)] = { employeeId: employee.id, date, status: "WO", locked: false };
    }
  }

  // Repair coverage gaps by moving an assigned employee off and a WO employee onto the date.
  for (let pass = 0; pass < 3; pass++) {
    const issues = validateRoster(roster, config, month);
    const coverage = issues.filter((i) => i.code === "NO_COVERAGE" || i.code === "UNDERSTAFFED");
    if (coverage.length === 0) break;
    let changed = false;
    for (const issue of coverage) {
      if (!issue.processId || !issue.date) continue;
      const process = config.processes.find((p) => p.id === issue.processId);
      const assignees = staff.get(issue.processId) ?? [];
      if (issue.code === "NO_COVERAGE" && process?.calendarType === "ALL_365" && assignees.length === 1) continue;
      const gapDate = issue.date;
      const currentErrors = validateRoster(roster, config, month).length;
      for (const employeeId of assignees) {
        if (roster[cellKey(employeeId, gapDate)]?.status !== "WO") continue;
        const woCell = roster[cellKey(employeeId, gapDate)];
        if (woCell.locked) continue;
        const start = weekStart(gapDate);
        const week = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(`${start}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10);
        }).filter((d) => days.includes(d));
        for (const sourceDate of week) {
          const source = roster[cellKey(employeeId, sourceDate)];
          if (!source || source.status !== "WORK" || source.locked) continue;
          roster[cellKey(employeeId, gapDate)] = { employeeId, date: gapDate, status: "WORK", locked: false };
          roster[cellKey(employeeId, sourceDate)] = { employeeId, date: sourceDate, status: "WO", locked: false };
          if (validateRoster(roster, config, month).length >= currentErrors) {
            roster[cellKey(employeeId, gapDate)] = woCell;
            roster[cellKey(employeeId, sourceDate)] = source;
          } else {
            changed = true;
            break;
          }
        }
        if (changed) break;
      }
      if (!coverage.length) break;
    }
  }

  return { roster, issues: validateRoster(roster, config, month) };
}

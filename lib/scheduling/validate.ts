import type { Config, Issue, Roster } from "../types";
import { daysInMonth, weekday, weekStart, cellKey } from "./dates";
import { holidaySet, requiredCoverage, staffByProcess } from "./coverage";

const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function fullWeeksInMonth(days: string[]): string[][] {
  const set = new Set(days);
  const starts = new Set<string>();
  for (const date of days) starts.add(weekStart(date));
  return Array.from(starts).sort().map(function (start) {
    const dates: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(`${start}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + i);
      dates.push(d.toISOString().slice(0, 10));
    }
    return dates.every((d) => set.has(d)) ? dates : null;
  }).filter((w): w is string[] => w !== null);
}

export function validateRoster(roster: Roster, config: Config, month: string): Issue[] {
  const issues: Issue[] = [];
  const holidays = holidaySet(config);
  const staff = staffByProcess(config);
  const days = daysInMonth(month);
  const employeeName = (id: string) => config.employees.find((e) => e.id === id)?.name ?? id;

  for (const process of config.processes) {
    const brand = config.brands.find((b) => b.id === process.brandId);
    const brandName = brand?.name ?? process.brandId;
    const assignees = staff.get(process.id) ?? [];

    for (const date of days) {
      const required = requiredCoverage(process, date, holidays);
      if (required === 0) continue;
      const coveredIds = assignees.slice();
      for (const employee of config.employees) {
        const cell = roster[cellKey(employee.id, date)];
        if (cell?.status === "WORK" && cell.coverProcessId === process.id && !coveredIds.includes(employee.id)) {
          coveredIds.push(employee.id);
        }
      }
      const notWorking = coveredIds.filter((id) => roster[cellKey(id, date)]?.status !== "WORK");
      const workCount = coveredIds.filter((id) => roster[cellKey(id, date)]?.status === "WORK").length;
      if (workCount === 0) {
        const names = notWorking.length
          ? notWorking.map((id) => {
              const status = roster[cellKey(id, date)]?.status ?? "WORK";
              return `${employeeName(id)} (${status})`;
            }).join(", ")
          : "no assignees";
        issues.push({
          id: `NO_COVERAGE|${process.id}|${date}`,
          severity: "error", code: "NO_COVERAGE", brandId: brand?.id,
          processId: process.id, date,
          message: `${brandName} — ${process.name} has no coverage on ${date} (${dayNames[weekday(date)]}). Not working: ${names}.`,
          suggestions: [
            `Move an assigned employee's WO to another WORK day in the same week.`,
            `Ask a floater or same-pod employee who is on WO that day to cover.`,
            `No backup found, add a floater.`,
          ],
        });
      } else if (workCount < required) {
        const names = notWorking.map((id) => `${employeeName(id)} (${roster[cellKey(id, date)]?.status ?? "WO"})`).join(", ");
        issues.push({
          id: `UNDERSTAFFED|${process.id}|${date}|${required}|${workCount}`,
          severity: "error", code: "UNDERSTAFFED", brandId: brand?.id,
          processId: process.id, date,
          message: `${brandName} — ${process.name} is understaffed on ${date} (${dayNames[weekday(date)]}): needs ${required}, has ${workCount}. Not working: ${names || "none"}.`,
          suggestions: [
            `Move an assigned employee's WO to another WORK day in the same week.`,
            `Ask a floater or same-pod employee who is on WO that day to cover.`,
            `No backup found, add a floater.`,
          ],
        });
      }
    }

    if (process.calendarType !== "MON_SAT_EXCEPT_PH" && assignees.length === 1) {
      issues.push({
        id: `SINGLE_POINT_OF_FAILURE|${process.id}`,
        severity: "warning", code: "SINGLE_POINT_OF_FAILURE", brandId: brand?.id,
        processId: process.id,
        message: `${brandName} — ${process.name} is a single point of failure: it has exactly one assignee (${employeeName(assignees[0])}).`,
        suggestions: ["Add another assignee or a floater backup to this process."],
      });
    }
  }

  const weeks = fullWeeksInMonth(days);
  for (const employee of config.employees) {
    for (const week of weeks) {
      const hasNonWork = week.some((date) => roster[cellKey(employee.id, date)]?.status !== "WORK");
      if (!hasNonWork) {
        issues.push({
          id: `NO_WEEKLY_OFF|${employee.id}|${weekStart(week[0])}`,
          severity: "error", code: "NO_WEEKLY_OFF", employeeId: employee.id,
          date: week[0],
          message: `${employee.name} has no weekly off in the full week starting ${week[0]} (${dayNames[weekday(week[0])]}).`,
          suggestions: ["Move one unlocked WORK day in this week to WO."],
        });
      }
    }

    const preferred = employee.preferredOffDays ?? [];
    if (preferred.length > 0 && weeks.length > 0) {
      const missedWeeks = weeks.filter((week) =>
        !week.some((date) => preferred.includes(weekday(date)) && roster[cellKey(employee.id, date)]?.status !== "WORK")
      ).length;
      if (missedWeeks > weeks.length / 2) {
        issues.push({
          id: `PREFERENCE_VIOLATED|${employee.id}`,
          severity: "warning", code: "PREFERENCE_VIOLATED", employeeId: employee.id,
          message: `${employee.name}'s preferred weekday off was not honoured in ${missedWeeks} of ${weeks.length} full weeks.`,
          suggestions: ["When coverage permits, assign WO on a preferred weekday in missed full weeks."],
        });
      }
    }

    let run = 0;
    let runStart = "";
    for (const date of days) {
      if (roster[cellKey(employee.id, date)]?.status === "WORK") {
        if (run === 0) runStart = date;
        run++;
        if (run === 7) {
          issues.push({
            id: `TOO_MANY_CONSECUTIVE_DAYS|${employee.id}|${date}`,
            severity: "error", code: "TOO_MANY_CONSECUTIVE_DAYS", employeeId: employee.id,
            date,
            message: `${employee.name} has more than 6 consecutive WORK days from ${runStart} through ${date}.`,
            suggestions: ["Move one unlocked WORK day in the run to WO."],
          });
        }
      } else {
        run = 0;
      }
    }
  }

  return issues;
}

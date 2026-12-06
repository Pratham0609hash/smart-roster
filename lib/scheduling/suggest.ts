import type { Config, Issue, Roster } from "../types";
import { cellKey, daysInMonth, weekStart } from "./dates";
import { validateRoster } from "./validate";

export type Suggestion = { description: string; apply: Roster };

export function suggestFixes(roster: Roster, config: Config, month: string, issue: Issue): Suggestion[] {
  if (issue.code !== "NO_COVERAGE" && issue.code !== "UNDERSTAFFED") return [];
  if (!issue.processId || !issue.date) return [];

  const options: Suggestion[] = [];
  const process = config.processes.find((p) => p.id === issue.processId);
  if (!process) return [];
  const brand = config.brands.find((b) => b.id === process.brandId);
  const baseErrorCount = validateRoster(roster, config, month).length;
  const days = daysInMonth(month);
  const assignedIds = config.assignments.filter((a) => a.processId === process.id).map((a) => a.employeeId);

  // (a) Swap an assigned employee's unlocked WO on the gap date with a WORK day in the same week.
  for (const employeeId of assignedIds) {
    const gap = roster[cellKey(employeeId, issue.date)];
    if (!gap || gap.status !== "WO" || gap.locked) continue;
    const start = weekStart(issue.date);
    for (let i = 0; i < 7; i++) {
      const d = new Date(`${start}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + i);
      const sourceDate = d.toISOString().slice(0, 10);
      if (!days.includes(sourceDate)) continue;
      const source = roster[cellKey(employeeId, sourceDate)];
      if (!source || source.status !== "WORK" || source.locked) continue;
      const clone: Roster = Object.fromEntries(Object.entries(roster).map(([key, cell]) => [key, { ...cell }]));
      clone[cellKey(employeeId, issue.date)] = { employeeId, date: issue.date, status: "WORK", locked: false };
      clone[cellKey(employeeId, sourceDate)] = { employeeId, date: sourceDate, status: "WO", locked: false };
      const remaining = validateRoster(clone, config, month);
      const removed = baseErrorCount - remaining.length;
      if (removed > 0) {
        const name = config.employees.find((e) => e.id === employeeId)?.name ?? employeeId;
        options.push({
          description: `Move ${name} from WO on ${sourceDate} to cover ${issue.date}, while setting ${sourceDate} to WO.`,
          apply: clone,
        });
      }
    }
  }

  // (b) Floater or same-pod employee who is on an unlocked WO can cover the gap.
  for (const employee of config.employees) {
    if (assignedIds.includes(employee.id)) continue;
    const cell = roster[cellKey(employee.id, issue.date)];
    if (!cell || cell.status !== "WO" || cell.locked) continue;
    const eligible = employee.isFloater || (brand ? employee.podId === brand.podId : false);
    if (!eligible) continue;
    const clone: Roster = Object.fromEntries(Object.entries(roster).map(([key, value]) => [key, { ...value }]));
    clone[cellKey(employee.id, issue.date)] = { employeeId: employee.id, date: issue.date, status: "WORK", locked: false };
    const remaining = validateRoster(clone, config, month);
    if (baseErrorCount - remaining.length > 0) {
      options.push({
        description: `Ask ${employee.name} (${employee.isFloater ? "floater" : "same pod"}) to cover ${brand?.name ?? process.brandId} — ${process.name} on ${issue.date}.`,
        apply: clone,
      });
    }
  }

  const distinct = options.filter((option, index, all) =>
    all.findIndex((o) => o.description === option.description) === index,
  );

  distinct.sort((a, b) => {
    const deltaA = baseErrorCount - validateRoster(a.apply, config, month).length;
    const deltaB = baseErrorCount - validateRoster(b.apply, config, month).length;
    return deltaB - deltaA;
  });
  return distinct.slice(0, 5);
}

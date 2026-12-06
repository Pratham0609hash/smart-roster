import type { Assignment, Employee, Issue, Shift } from "@/lib/types";
import { compareShifts, formatHours, shiftDurationMinutes, shiftsOverlap } from "@/lib/scheduling/time";

export function findIssues(employees: Employee[], shifts: Shift[], assignments: Assignment[]): Issue[] {
  const issues: Issue[] = [];
  const shiftsById = new Map(shifts.map((shift) => [shift.id, shift]));

  for (const shift of [...shifts].sort(compareShifts)) {
    const assigned = new Set(
      assignments.filter((assignment) => assignment.shiftId === shift.id).map((assignment) => assignment.employeeId),
    );
    if (assigned.size < shift.required) {
      issues.push({
        id: `unfilled:${shift.id}`,
        kind: "unfilled",
        message: `${shift.day} ${shift.start}-${shift.end}: ${assigned.size} of ${shift.required} ${shift.role} assigned.`,
      });
    }
  }

  const seenPairs = new Set<string>();

  for (const employee of employees) {
    const employeeShifts = uniqueShifts(employee.id, assignments, shiftsById);
    let minutes = 0;

    for (const shift of employeeShifts) {
      minutes += shiftDurationMinutes(shift);
      if (employee.role !== shift.role) {
        issues.push({
          id: `role:${shift.id}:${employee.id}`,
          kind: "role",
          message: `${employee.name} is assigned as ${shift.role} on ${shift.day}, but their role is ${employee.role}.`,
        });
      }
      if (employee.unavailable.includes(shift.day)) {
        issues.push({
          id: `unavailable:${shift.id}:${employee.id}`,
          kind: "unavailable",
          message: `${employee.name} is assigned on ${shift.day} but is unavailable that day.`,
        });
      }
    }

    if (minutes > employee.maxHours * 60) {
      issues.push({
        id: `hours:${employee.id}`,
        kind: "hours",
        message: `${employee.name} is scheduled for ${formatHours(minutes)} hours, over the ${employee.maxHours} hour limit.`,
      });
    }

    for (let i = 0; i < employeeShifts.length; i++) {
      for (let j = i + 1; j < employeeShifts.length; j++) {
        const left = employeeShifts[i];
        const right = employeeShifts[j];
        if (!shiftsOverlap(left, right)) continue;
        const key = [left.id, right.id].sort().join(":");
        if (seenPairs.has(`${employee.id}:${key}`)) continue;
        seenPairs.add(`${employee.id}:${key}`);
        issues.push({
          id: `overlap:${employee.id}:${key}`,
          kind: "overlap",
          message: `${employee.name} has overlapping shifts on ${left.day} (${left.start}-${left.end} and ${right.start}-${right.end}).`,
        });
      }
    }
  }

  return issues;
}

function uniqueShifts(
  employeeId: string,
  assignments: Assignment[],
  shiftsById: Map<string, Shift>,
): Shift[] {
  const ids = new Set(
    assignments.filter((assignment) => assignment.employeeId === employeeId).map((assignment) => assignment.shiftId),
  );
  return Array.from(ids).flatMap((id) => {
    const shift = shiftsById.get(id);
    return shift ? [shift] : [];
  });
}

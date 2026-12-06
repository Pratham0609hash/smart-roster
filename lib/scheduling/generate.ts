import type { Assignment, Employee, Shift } from "@/lib/types";
import { compareShifts, shiftDurationMinutes, shiftsOverlap } from "@/lib/scheduling/time";

export function generateRoster(employees: Employee[], shifts: Shift[]): Assignment[] {
  const usedMinutes = new Map<string, number>();
  const taken = new Map<string, Shift[]>();
  const assignments: Assignment[] = [];

  for (const shift of [...shifts].sort(compareShifts)) {
    const duration = shiftDurationMinutes(shift);
    const needed = Math.max(0, Math.floor(shift.required));

    const candidates = employees
      .filter((employee) => employee.role === shift.role)
      .filter((employee) => !employee.unavailable.includes(shift.day))
      .filter((employee) => (usedMinutes.get(employee.id) ?? 0) + duration <= employee.maxHours * 60)
      .filter((employee) => !(taken.get(employee.id) ?? []).some((existing) => shiftsOverlap(existing, shift)))
      .sort((a, b) => {
        const byHours = (usedMinutes.get(a.id) ?? 0) - (usedMinutes.get(b.id) ?? 0);
        if (byHours !== 0) return byHours;
        const byName = a.name.localeCompare(b.name);
        if (byName !== 0) return byName;
        return a.id.localeCompare(b.id);
      });

    for (const employee of candidates.slice(0, needed)) {
      assignments.push({ shiftId: shift.id, employeeId: employee.id });
      usedMinutes.set(employee.id, (usedMinutes.get(employee.id) ?? 0) + duration);
      taken.set(employee.id, [...(taken.get(employee.id) ?? []), shift]);
    }
  }

  return assignments;
}

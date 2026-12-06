"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { generateRoster } from "@/lib/scheduling";
import { sampleAssignments, sampleEmployees, sampleShifts } from "@/lib/sample";
import type { Assignment, Employee, Shift } from "@/lib/types";

type EmployeeInput = Omit<Employee, "id">;
type ShiftInput = Omit<Shift, "id">;

type RosterState = {
  employees: Employee[];
  shifts: Shift[];
  assignments: Assignment[];
  addEmployee: (input: EmployeeInput) => void;
  removeEmployee: (id: string) => void;
  addShift: (input: ShiftInput) => void;
  removeShift: (id: string) => void;
  generate: () => void;
  resetToSample: () => void;
};

export const useRosterStore = create<RosterState>()(
  persist(
    (set, get) => ({
      employees: sampleEmployees,
      shifts: sampleShifts,
      assignments: sampleAssignments,
      addEmployee: (input) =>
        set((state) => ({
          employees: [...state.employees, { ...input, id: crypto.randomUUID() }],
        })),
      removeEmployee: (id) =>
        set((state) => ({
          employees: state.employees.filter((employee) => employee.id !== id),
          assignments: state.assignments.filter((assignment) => assignment.employeeId !== id),
        })),
      addShift: (input) =>
        set((state) => ({
          shifts: [...state.shifts, { ...input, id: crypto.randomUUID() }],
        })),
      removeShift: (id) =>
        set((state) => ({
          shifts: state.shifts.filter((shift) => shift.id !== id),
          assignments: state.assignments.filter((assignment) => assignment.shiftId !== id),
        })),
      generate: () => {
        const { employees, shifts } = get();
        set({ assignments: generateRoster(employees, shifts) });
      },
      resetToSample: () =>
        set({
          employees: sampleEmployees,
          shifts: sampleShifts,
          assignments: sampleAssignments,
        }),
    }),
    {
      name: "smart-roster",
      skipHydration: true,
      storage: createJSONStorage(() =>
        typeof window === "undefined"
          ? {
              getItem: () => null,
              setItem: () => {},
              removeItem: () => {},
            }
          : localStorage,
      ),
    },
  ),
);

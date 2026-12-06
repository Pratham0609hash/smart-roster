import type { Employee, Shift } from "@/lib/types";
import { generateRoster } from "@/lib/scheduling/generate";

export const sampleEmployees: Employee[] = [
  { id: "ava", name: "Ava Morales", role: "Server", maxHours: 24, unavailable: ["Sun"] },
  { id: "ben", name: "Ben Ortiz", role: "Server", maxHours: 16, unavailable: ["Mon"] },
  { id: "chloe", name: "Chloe Singh", role: "Cook", maxHours: 32, unavailable: [] },
];

export const sampleShifts: Shift[] = [
  { id: "mon-server", day: "Mon", start: "09:00", end: "17:00", role: "Server", required: 1 },
  { id: "mon-cook", day: "Mon", start: "09:00", end: "17:00", role: "Cook", required: 1 },
  { id: "tue-server", day: "Tue", start: "09:00", end: "17:00", role: "Server", required: 2 },
  { id: "wed-server", day: "Wed", start: "09:00", end: "17:00", role: "Server", required: 1 },
  { id: "thu-server", day: "Thu", start: "09:00", end: "17:00", role: "Server", required: 1 },
  { id: "fri-server", day: "Fri", start: "09:00", end: "17:00", role: "Server", required: 1 },
  { id: "fri-cook", day: "Fri", start: "09:00", end: "17:00", role: "Cook", required: 1 },
  { id: "sat-server", day: "Sat", start: "11:00", end: "15:00", role: "Server", required: 1 },
  { id: "sun-cook", day: "Sun", start: "11:00", end: "15:00", role: "Cook", required: 1 },
];

export const sampleAssignments = generateRoster(sampleEmployees, sampleShifts);

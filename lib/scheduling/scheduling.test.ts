import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { sampleEmployees, sampleShifts } from "@/lib/sample";
import { findIssues, generateRoster } from "@/lib/scheduling";
import type { Assignment, Day, Employee, Shift } from "@/lib/types";

describe("scheduling modules", () => {
  it("stays free of React imports", () => {
    const dir = path.join(process.cwd(), "lib", "scheduling");
    const files = readdirSync(dir).filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"));
    for (const file of files) {
      const source = readFileSync(path.join(dir, file), "utf8");
      expect(source).not.toMatch(/from\s+["']react["']/);
      expect(source).not.toMatch(/from\s+["']react-dom["']/);
    }
  });
});

describe("generateRoster", () => {
  it("fills shifts without breaking availability or hour limits", () => {
    const assignments = generateRoster(sampleEmployees, sampleShifts);
    const who = (shiftId: string) =>
      assignments
        .filter((assignment) => assignment.shiftId === shiftId)
        .map((assignment) => assignment.employeeId)
        .sort();

    expect(who("mon-server")).toEqual(["ava"]);
    expect(who("mon-cook")).toEqual(["chloe"]);
    expect(who("tue-server")).toEqual(["ava", "ben"]);
    expect(who("wed-server")).toEqual(["ben"]);
    expect(who("thu-server")).toEqual(["ava"]);
    expect(who("fri-server")).toEqual([]);
    expect(who("fri-cook")).toEqual(["chloe"]);
    expect(who("sat-server")).toEqual([]);
    expect(who("sun-cook")).toEqual(["chloe"]);
  });
});

describe("findIssues", () => {
  it("reports shifts the generator could not fill", () => {
    const assignments = generateRoster(sampleEmployees, sampleShifts);
    const issues = findIssues(sampleEmployees, sampleShifts, assignments);
    expect(issues.map((issue) => issue.id).sort()).toEqual(["unfilled:fri-server", "unfilled:sat-server"]);
  });

  it("reports role, availability, hours, and overlap problems", () => {
    const employees: Employee[] = [
      { id: "a", name: "Ava", role: "Server", maxHours: 8, unavailable: ["Sun"] },
    ];
    const shifts: Shift[] = [
      { id: "s1", day: "Mon", start: "09:00", end: "17:00", role: "Cook", required: 1 },
      { id: "s2", day: "Mon", start: "12:00", end: "18:00", role: "Server", required: 1 },
      { id: "s3", day: "Sun", start: "11:00", end: "15:00", role: "Server", required: 1 },
    ];
    const assignments: Assignment[] = [
      { shiftId: "s1", employeeId: "a" },
      { shiftId: "s2", employeeId: "a" },
      { shiftId: "s3", employeeId: "a" },
    ];

    const kinds = findIssues(employees, shifts, assignments).map((issue) => issue.kind);
    expect(kinds).toContain("role");
    expect(kinds).toContain("overlap");
    expect(kinds).toContain("hours");
    expect(kinds).toContain("unavailable");
  });

  it("ignores a day that is not marked unavailable", () => {
    const day: Day = "Mon";
    const employees: Employee[] = [{ id: "a", name: "Ava", role: "Server", maxHours: 40, unavailable: [] }];
    const shifts: Shift[] = [{ id: "s1", day, start: "09:00", end: "13:00", role: "Server", required: 1 }];
    const issues = findIssues(employees, shifts, [{ shiftId: "s1", employeeId: "a" }]);
    expect(issues).toEqual([]);
  });
});

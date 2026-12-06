import { describe, it, expect } from "vitest";
import type { Config, Roster } from "../types";
import { seedConfig } from "../seed";
import { daysInMonth, cellKey } from "./dates";
import { validateRoster } from "./validate";

const month = "2026-12";

describe("validateRoster", () => {
  it("flags NO_COVERAGE for a 365-day single assignee on WO", () => {
    const config: Config = {
      ...seedConfig,
      processes: [{ id: "p", brandId: "b1", name: "Owner", calendarType: "ALL_365", minCoverage: 1 }],
      assignments: [{ employeeId: "e3", processId: "p" }],
    };
    const roster: Roster = {};
    for (const date of daysInMonth(month)) roster[cellKey("e3", date)] = { employeeId: "e3", date, status: "WO", locked: false };
    const issues = validateRoster(roster, config, month);
    expect(issues.some((i) => i.code === "NO_COVERAGE" && i.processId === "p")).toBe(true);
  });

  it("flags NO_WEEKLY_OFF and TOO_MANY_CONSECUTIVE_DAYS for an all-WORK month", () => {
    const config: Config = { ...seedConfig, processes: [], assignments: [] };
    const roster: Roster = {};
    for (const employee of config.employees) {
      for (const date of daysInMonth(month)) roster[cellKey(employee.id, date)] = { employeeId: employee.id, date, status: "WORK", locked: false };
    }
    const issues = validateRoster(roster, config, month);
    expect(issues.some((i) => i.code === "NO_WEEKLY_OFF")).toBe(true);
    expect(issues.some((i) => i.code === "TOO_MANY_CONSECUTIVE_DAYS")).toBe(true);
  });
});

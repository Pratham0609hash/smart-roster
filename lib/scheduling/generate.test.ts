import { describe, it, expect } from "vitest";
import { seedConfig } from "../seed";
import { cellKey } from "./dates";
import { generateRoster } from "./generate";

const month = "2026-12";

describe("generateRoster", () => {
  it("returns a SPOF issue for Urban Nest instead of silent success", () => {
    const result = generateRoster(seedConfig, month);
    expect(result.issues.some((i) => i.code === "SINGLE_POINT_OF_FAILURE" && i.brandId === "b1")).toBe(true);
  });

  it("applies approved leaves and preserves locked cells", () => {
    const lockedKey = cellKey("e1", "2026-12-10");
    const result = generateRoster(seedConfig, month, {
      [lockedKey]: { employeeId: "e1", date: "2026-12-10", status: "WO", locked: true },
    });
    expect(result.roster[cellKey("e5", "2026-12-08")]?.status).toBe("LEAVE");
    expect(result.roster[lockedKey]?.status).toBe("WO");
  });

  it("has no consecutive-run or weekly-off errors on the seed month", () => {
    const result = generateRoster(seedConfig, month);
    expect(result.issues.filter((i) => i.code === "TOO_MANY_CONSECUTIVE_DAYS")).toHaveLength(0);
    expect(result.issues.filter((i) => i.code === "NO_WEEKLY_OFF")).toHaveLength(0);
  });

  it("emits at most one preference violation per employee", () => {
    const result = generateRoster(seedConfig, month);
    const preferenceIssues = result.issues.filter((i) => i.code === "PREFERENCE_VIOLATED");
    expect(preferenceIssues.length).toBeLessThanOrEqual(seedConfig.employees.length);
  });

  it("keeps Urban Nest coverage gaps visible on the owner's weekly-off days", () => {
    const result = generateRoster(seedConfig, month);
    expect(result.issues.some((i) => i.code === "SINGLE_POINT_OF_FAILURE" && i.brandId === "b1")).toBe(true);
    const ownerOffDates = Object.entries(result.roster)
      .filter(([key, cell]) => key.startsWith("e3|") && cell.status === "WO")
      .map(([, cell]) => cell.date);
    expect(ownerOffDates.length).toBeGreaterThan(0);
    expect(result.issues.some((i) => i.code === "NO_COVERAGE" && i.processId === "pr1" && i.date && ownerOffDates.includes(i.date))).toBe(true);
  });

  it("has no understaffed issues and only Urban Nest owner-off coverage gaps", () => {
    const result = generateRoster(seedConfig, month);
    expect(result.issues.filter((i) => i.code === "UNDERSTAFFED")).toHaveLength(0);
    const noCoverage = result.issues.filter((i) => i.code === "NO_COVERAGE");
    expect(noCoverage.length).toBeGreaterThan(0);
    expect(noCoverage.every((i) => i.brandId === "b1")).toBe(true);
  });
});

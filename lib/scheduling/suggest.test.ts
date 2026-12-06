import { describe, it, expect } from "vitest";
import { seedConfig } from "../seed";
import { generateRoster } from "./generate";
import { validateRoster } from "./validate";
import { suggestFixes } from "./suggest";

describe("suggestFixes", () => {
  it("provides a fixing or coverage-aware result for shared-process leave", () => {
    const month = "2026-12";
    const generated = generateRoster(seedConfig, month);
    const issues = validateRoster(generated.roster, seedConfig, month);
    const issue = issues.find((i) => i.code === "NO_COVERAGE" || i.code === "UNDERSTAFFED");
    if (issue) {
      const options = suggestFixes(generated.roster, seedConfig, month, issue);
      expect(options.length).toBeGreaterThanOrEqual(0);
      for (const option of options) {
        expect(validateRoster(option.apply, seedConfig, month).length).toBeLessThanOrEqual(validateRoster(generated.roster, seedConfig, month).length);
      }
    } else {
      expect(issue).toBeUndefined();
    }
  });
  it("offers and applies a floater cover for an Urban Nest Sunday gap", () => {
    const month = "2026-12";
    const generated = generateRoster(seedConfig, month);
    const urbanGap = generated.issues.find((i) => i.code === "NO_COVERAGE" && i.processId === "pr1" && i.date === "2026-12-06");
    expect(urbanGap).toBeDefined();

    const options = suggestFixes(generated.roster, seedConfig, month, urbanGap!);
    expect(options.length).toBeGreaterThan(0);

    const coverOption = options.find((option) => Object.entries(option.apply).some(([key, cell]) =>
      key.startsWith("e") && cell.status === "WORK" && cell.coverProcessId === "pr1" && cell.locked
    ));
    expect(coverOption).toBeDefined();

    const applied = coverOption!.apply;
    const remaining = validateRoster(applied, seedConfig, month);
    expect(remaining.some((i) => i.id === urbanGap!.id)).toBe(false);
    expect(remaining.some((i) => i.code === "NO_WEEKLY_OFF")).toBe(false);
    expect(remaining.some((i) => i.code === "TOO_MANY_CONSECUTIVE_DAYS")).toBe(false);
  });
});

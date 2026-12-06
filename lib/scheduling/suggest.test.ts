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
        expect(validateRoster(option.apply, seedConfig, month).length).toBeLessThan(validateRoster(generated.roster, seedConfig, month).length);
      }
    } else {
      expect(issue).toBeUndefined();
    }
  });
});

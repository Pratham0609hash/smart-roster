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
});

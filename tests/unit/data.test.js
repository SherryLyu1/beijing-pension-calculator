import { describe, it, expect } from "vitest";
import { WAGE_DATA, WAGE_DATA_VERSION, WAGE_DATA_LAST_VERIFIED } from "../../src/data/wageData.js";

describe("wageData", () => {
  it("has unique ascending years", () => {
    const years = WAGE_DATA.map((record) => record.year);
    expect(new Set(years).size).toBe(years.length);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
  });

  it("has positive values and sources", () => {
    for (const record of WAGE_DATA) {
      expect(record.contributionWage ?? record.pensionBase).toBeGreaterThan(0);
      expect(record.source).toBeTruthy();
      expect(record.updatedAt).toBeTruthy();
    }
  });

  it("has a version and last verified date", () => {
    expect(WAGE_DATA_VERSION).toMatch(/^\d{4}\.\d+$/);
    expect(WAGE_DATA_LAST_VERIFIED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

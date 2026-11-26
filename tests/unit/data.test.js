import { describe, it, expect } from "vitest";
import { WAGE_DATA, WAGE_DATA_VERSION, WAGE_DATA_LAST_VERIFIED } from "../../src/data/wageData.js";

describe("wageData", () => {
  it("has unique ascending integer years", () => {
    const years = WAGE_DATA.map((record) => record.year);
    expect(years.every(Number.isInteger)).toBe(true);
    expect(new Set(years).size).toBe(years.length);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
  });

  it("has positive values for every present series", () => {
    for (const record of WAGE_DATA) {
      expect(record.contributionWage != null || record.pensionBase != null).toBe(true);
      if (record.contributionWage != null) {
        expect(record.contributionWage).toBeGreaterThan(0);
      }
      if (record.pensionBase != null) {
        expect(record.pensionBase).toBeGreaterThan(0);
      }
    }
  });

  it("has sources and an http source URL", () => {
    for (const record of WAGE_DATA) {
      expect(record.source).toBeTruthy();
      expect(record.updatedAt).toBeTruthy();
      expect(record.sourceUrl.startsWith("http")).toBe(true);
    }
  });

  it("has a version starting with the latest year", () => {
    expect(WAGE_DATA_VERSION).toMatch(/^\d{4}\.\d+$/);
    const latestYear = WAGE_DATA[WAGE_DATA.length - 1].year;
    expect(WAGE_DATA_VERSION.startsWith(String(latestYear))).toBe(true);
  });

  it("has a valid calendar date for last verified", () => {
    expect(WAGE_DATA_LAST_VERIFIED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const [year, month, day] = WAGE_DATA_LAST_VERIFIED.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    expect(parsed.getUTCFullYear()).toBe(year);
    expect(parsed.getUTCMonth()).toBe(month - 1);
    expect(parsed.getUTCDate()).toBe(day);
  });

  it("is frozen so consumers cannot mutate the official data", () => {
    expect(Object.isFrozen(WAGE_DATA)).toBe(true);
    for (const record of WAGE_DATA) {
      expect(Object.isFrozen(record)).toBe(true);
    }
  });
});

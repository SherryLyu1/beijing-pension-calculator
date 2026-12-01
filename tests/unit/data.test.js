import { describe, it, expect } from "vitest";
import { WAGE_DATA, WAGE_DATA_VERSION, WAGE_DATA_LAST_VERIFIED } from "../../src/data/wageData.js";
import {
  POLICY_SOURCES,
  POLICY_SOURCES_LAST_VERIFIED,
  getPolicySource,
} from "../../src/config/policySources.js";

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

  it("marks 2025 as historical and structures 2026 source refs", () => {
    const [record2025, record2026] = WAGE_DATA;

    expect(record2025.kind).toBe("historical");
    expect(record2025.sourceRefs).toBeUndefined();
    expect(record2026.sourceRefs.contributionWage).toEqual({ sourceId: "S05", year: 2026 });
    expect(record2026.sourceRefs.pensionBase).toEqual({ sourceId: "S04", year: 2026 });

    for (const ref of Object.values(record2026.sourceRefs)) {
      const source = getPolicySource(ref.sourceId, ref.year);
      expect(source, `${ref.sourceId}/${ref.year}`).not.toBeNull();
      expect(source.year).toBe(2026);
      expect(source.url.startsWith("https://")).toBe(true);
    }
  });
});

describe("policySources", () => {
  it("contains exactly S01–S09 with unique ids", () => {
    const ids = POLICY_SOURCES.map((source) => source.id);

    expect(ids).toEqual(["S01", "S02", "S03", "S04", "S05", "S06", "S07", "S08", "S09"]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has all required fields and https links", () => {
    for (const source of POLICY_SOURCES) {
      for (const field of [
        "id",
        "title",
        "issuer",
        "documentNumber",
        "date",
        "purpose",
        "url",
        "lastVerified",
      ]) {
        expect(source[field], `${source.id}.${field}`).toBeTruthy();
      }
      expect(source.url.startsWith("https://")).toBe(true);
      expect(source.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("keeps data sources S04/S05 in sync with the built-in wage data", () => {
    expect(getPolicySource("S04").lastVerified).toBe(WAGE_DATA_LAST_VERIFIED);
    expect(getPolicySource("S05").lastVerified).toBe(WAGE_DATA_LAST_VERIFIED);
    expect(POLICY_SOURCES_LAST_VERIFIED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("is frozen and resolves known ids only", () => {
    expect(Object.isFrozen(POLICY_SOURCES)).toBe(true);
    for (const source of POLICY_SOURCES) {
      expect(Object.isFrozen(source)).toBe(true);
    }
    expect(getPolicySource("S01").title).toContain("国务院");
    expect(getPolicySource("S99")).toBeNull();
  });

  it("resolves dated versions without changing latest lookup", () => {
    const latest = getPolicySource("S04");
    const version = getPolicySource("S04", 2026);

    expect(version).not.toBeNull();
    expect(version.year).toBe(2026);
    expect(version.url).toBe(latest.url);
    expect(version.documentNumber).toBe(latest.documentNumber);
    expect(getPolicySource("S04", 2025)).toBeNull();
    expect(getPolicySource("S01", 2026)).toBeNull();
    expect(Object.isFrozen(version)).toBe(true);
  });
});

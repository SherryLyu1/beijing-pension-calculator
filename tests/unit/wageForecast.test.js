import { describe, it, expect } from "vitest";
import { mergeWageData, buildWageSeries, SOURCE } from "../../src/calculator/wageForecast.js";

const builtin = [
  {
    year: 2025,
    contributionWage: 11937,
    pensionBase: 12049,
    source: "official",
    sourceUrl: "u",
    updatedAt: "2026-11-26",
  },
];

describe("mergeWageData", () => {
  it("lets overrides win and marks them", () => {
    const merged = mergeWageData(builtin, [
      { year: 2025, contributionWage: 13000, remark: "what-if" },
    ]);
    expect(merged[0].contributionWage).toBe(13000);
    expect(merged[0].pensionBase).toBe(12049);
    expect(merged[0].sourceType).toBe(SOURCE.OVERRIDE);
    expect(merged[0].contributionSource).toBe(SOURCE.OVERRIDE);
    expect(merged[0].pensionSource).toBe(SOURCE.BUILTIN);
  });
});

describe("buildWageSeries", () => {
  it("forecasts forward at the growth rate", () => {
    const series = buildWageSeries({
      records: [
        {
          year: 2026,
          contributionWage: 12000,
          pensionBase: 12000,
          sourceType: SOURCE.BUILTIN,
        },
      ],
      startYear: 2026,
      endYear: 2028,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBeCloseTo(12000, 6);
    expect(series[1].contributionWage).toBeCloseTo(12240, 6);
    expect(series[2].contributionWage).toBeCloseTo(12484.8, 6);
    expect(series[1].contributionSource).toBe(SOURCE.FORECAST);
    expect(series[1].pensionSource).toBe(SOURCE.FORECAST);
  });

  it("uses an override as the new forecast anchor", () => {
    const series = buildWageSeries({
      records: [
        {
          year: 2026,
          contributionWage: 12000,
          pensionBase: 12000,
          sourceType: SOURCE.BUILTIN,
        },
        { year: 2030, contributionWage: 13000, sourceType: SOURCE.OVERRIDE },
      ],
      startYear: 2026,
      endYear: 2031,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series.find((r) => r.year === 2030).contributionWage).toBe(13000);
    expect(series.find((r) => r.year === 2031).contributionWage).toBeCloseTo(13260, 6);
  });

  it("falls back to the other series when one is missing", () => {
    const series = buildWageSeries({
      records: [{ year: 2026, contributionWage: 12000, sourceType: SOURCE.BUILTIN }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBe(12000);
    expect(series[0].pensionBase).toBe(12000);
    expect(series[0].pensionSource).toBe(SOURCE.APPROXIMATE);
  });

  it("leaves missing data missing when fallback is off", () => {
    const series = buildWageSeries({
      records: [{ year: 2026, contributionWage: 12000, sourceType: SOURCE.BUILTIN }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: false,
    });
    expect(series[0].pensionBase).toBeNull();
    expect(series[0].pensionSource).toBeNull();
  });

  // REQUIRED PRODUCTION FIX TEST: the built-in data starts at 2025, but the
  // calculator starts at the current year 2026. buildWageSeries must seed
  // from the latest record before startYear, otherwise 2026 is missing.
  it("seeds from the latest record before startYear", () => {
    const series = buildWageSeries({
      records: [
        {
          year: 2025,
          contributionWage: 11937,
          pensionBase: 12049,
          sourceType: SOURCE.BUILTIN,
        },
      ],
      startYear: 2026,
      endYear: 2027,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBeCloseTo(11937 * 1.02, 6);
    expect(series[0].pensionBase).toBeCloseTo(12049 * 1.02, 6);
    expect(series[0].contributionSource).toBe(SOURCE.FORECAST);
    expect(series[0].pensionSource).toBe(SOURCE.FORECAST);
    expect(series[1].contributionWage).toBeCloseTo(11937 * 1.02 * 1.02, 6);
  });
});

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

  it("compounds the pre-seed forecast across a multi-year gap", () => {
    const series = buildWageSeries({
      records: [
        {
          year: 2025,
          contributionWage: 11937,
          pensionBase: 12049,
          sourceType: SOURCE.BUILTIN,
        },
      ],
      startYear: 2030,
      endYear: 2030,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBeCloseTo(11937 * 1.02 ** 5, 6);
    expect(series[0].pensionBase).toBeCloseTo(12049 * 1.02 ** 5, 6);
    expect(series[0].contributionSource).toBe(SOURCE.FORECAST);
    expect(series[0].pensionSource).toBe(SOURCE.FORECAST);
  });
});

describe("mergeWageData edge cases", () => {
  it("adds an override year absent from the built-in data", () => {
    const merged = mergeWageData(builtin, [
      {
        year: 2027,
        contributionWage: 14000,
        pensionBase: 15000,
        remark: "extra",
        updatedAt: "2026-12-01",
      },
    ]);
    expect(merged.map((record) => record.year)).toEqual([2025, 2027]);
    expect(merged[1]).toMatchObject({
      contributionWage: 14000,
      pensionBase: 15000,
      sourceType: SOURCE.OVERRIDE,
      contributionSource: SOURCE.OVERRIDE,
      pensionSource: SOURCE.OVERRIDE,
      remark: "extra",
      updatedAt: "2026-12-01",
    });
  });

  it("keeps a missing built-in series empty", () => {
    const merged = mergeWageData([
      {
        year: 2025,
        contributionWage: 11937,
        pensionBase: null,
        source: "official",
        updatedAt: "2026-11-26",
      },
    ]);
    expect(merged[0].pensionBase).toBeNull();
    expect(merged[0].pensionSource).toBeNull();
    expect(merged[0].contributionSource).toBe(SOURCE.BUILTIN);
  });

  it("keeps a missing built-in contribution empty", () => {
    const merged = mergeWageData([{ year: 2025, contributionWage: null, pensionBase: 12049 }]);
    expect(merged[0].contributionWage).toBeNull();
    expect(merged[0].contributionSource).toBeNull();
    expect(merged[0].pensionBase).toBe(12049);
    expect(merged[0].pensionSource).toBe(SOURCE.BUILTIN);
  });

  it("normalizes a missing series to null for a new override year", () => {
    const merged = mergeWageData([], [{ year: 2026, pensionBase: 12000 }]);
    expect(merged[0].contributionWage).toBeNull();
    expect(merged[0].contributionSource).toBeNull();
    expect(merged[0].pensionBase).toBe(12000);
    expect(merged[0].pensionSource).toBe(SOURCE.OVERRIDE);
  });

  it("merges an override that only sets pensionBase", () => {
    const merged = mergeWageData(builtin, [{ year: 2025, pensionBase: 13000 }]);
    expect(merged[0].contributionWage).toBe(11937);
    expect(merged[0].pensionBase).toBe(13000);
    expect(merged[0].contributionSource).toBe(SOURCE.BUILTIN);
    expect(merged[0].pensionSource).toBe(SOURCE.OVERRIDE);
  });

  it("treats empty override fields as absent", () => {
    const merged = mergeWageData(builtin, [
      { year: 2025, contributionWage: null, pensionBase: null },
    ]);
    expect(merged[0].contributionWage).toBe(11937);
    expect(merged[0].pensionBase).toBe(12049);
    expect(merged[0].contributionSource).toBe(SOURCE.BUILTIN);
    expect(merged[0].pensionSource).toBe(SOURCE.BUILTIN);
    expect(merged[0].sourceType).toBe(SOURCE.OVERRIDE);
  });

  it("preserves the built-in remark when the override has none", () => {
    const merged = mergeWageData(
      [{ ...builtin[0], remark: "official note" }],
      [{ year: 2025, contributionWage: 13000 }],
    );
    expect(merged[0].remark).toBe("official note");
    expect(merged[0].updatedAt).toBe("2026-11-26");
  });

  it("sorts unsorted built-in records and overrides by year", () => {
    const merged = mergeWageData(
      [
        { year: 2026, contributionWage: 12200, pensionBase: 12300 },
        { year: 2025, contributionWage: 11937, pensionBase: 12049 },
      ],
      [{ year: 2024, contributionWage: 11500, pensionBase: 11600 }],
    );
    expect(merged.map((record) => record.year)).toEqual([2024, 2025, 2026]);
  });
});

describe("buildWageSeries edge cases", () => {
  it("returns null series when no records exist", () => {
    const series = buildWageSeries({
      records: [],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0]).toEqual({
      year: 2026,
      contributionWage: null,
      pensionBase: null,
      contributionSource: null,
      pensionSource: null,
    });
  });

  it("falls back from pensionBase when only that series exists", () => {
    const series = buildWageSeries({
      records: [{ year: 2026, pensionBase: 12049, sourceType: SOURCE.BUILTIN }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBe(12049);
    expect(series[0].contributionSource).toBe(SOURCE.APPROXIMATE);
    expect(series[0].pensionBase).toBe(12049);
    expect(series[0].pensionSource).toBe(SOURCE.BUILTIN);
  });

  it("leaves contribution missing when only pensionBase exists and fallback is off", () => {
    const series = buildWageSeries({
      records: [{ year: 2026, pensionBase: 12049, sourceType: SOURCE.BUILTIN }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: false,
    });
    expect(series[0].contributionWage).toBeNull();
    expect(series[0].contributionSource).toBeNull();
    expect(series[0].pensionBase).toBe(12049);
    expect(series[0].pensionSource).toBe(SOURCE.BUILTIN);
  });

  it("approximates contribution from a prior pension-only anchor", () => {
    const series = buildWageSeries({
      records: [{ year: 2025, pensionBase: 12049, sourceType: SOURCE.BUILTIN }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBeCloseTo(12049 * 1.02, 6);
    expect(series[0].contributionSource).toBe(SOURCE.APPROXIMATE);
    expect(series[0].pensionBase).toBeCloseTo(12049 * 1.02, 6);
    expect(series[0].pensionSource).toBe(SOURCE.FORECAST);
  });

  it("approximates pension from a prior contribution-only anchor", () => {
    const series = buildWageSeries({
      records: [{ year: 2025, contributionWage: 11937, sourceType: SOURCE.BUILTIN }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBeCloseTo(11937 * 1.02, 6);
    expect(series[0].contributionSource).toBe(SOURCE.FORECAST);
    expect(series[0].pensionBase).toBeCloseTo(11937 * 1.02, 6);
    expect(series[0].pensionSource).toBe(SOURCE.APPROXIMATE);
  });

  it("keeps explicit per-series sources", () => {
    const series = buildWageSeries({
      records: [
        {
          year: 2026,
          contributionWage: 12000,
          pensionBase: 12100,
          contributionSource: SOURCE.OVERRIDE,
          pensionSource: SOURCE.APPROXIMATE,
          sourceType: SOURCE.BUILTIN,
        },
      ],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionSource).toBe(SOURCE.OVERRIDE);
    expect(series[0].pensionSource).toBe(SOURCE.APPROXIMATE);
  });

  it("uses sourceType when a per-series source is absent", () => {
    const series = buildWageSeries({
      records: [
        { year: 2026, contributionWage: 12000, pensionBase: 12000, sourceType: SOURCE.OVERRIDE },
      ],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionSource).toBe(SOURCE.OVERRIDE);
    expect(series[0].pensionSource).toBe(SOURCE.OVERRIDE);
  });

  it("defaults to the built-in source when no source metadata exists", () => {
    const series = buildWageSeries({
      records: [{ year: 2026, contributionWage: 12000, pensionBase: 12000 }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionSource).toBe(SOURCE.BUILTIN);
    expect(series[0].pensionSource).toBe(SOURCE.BUILTIN);
  });

  it("enables fallback by default", () => {
    const series = buildWageSeries({
      records: [{ year: 2026, contributionWage: 12000, sourceType: SOURCE.BUILTIN }],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
    });
    expect(series[0].pensionBase).toBe(12000);
    expect(series[0].pensionSource).toBe(SOURCE.APPROXIMATE);
  });

  it("uses the latest prior record as the anchor", () => {
    const series = buildWageSeries({
      records: [
        { year: 2024, contributionWage: 10000, pensionBase: 10000 },
        { year: 2025, contributionWage: 11937, pensionBase: 12049 },
      ],
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBeCloseTo(11937 * 1.02, 6);
    expect(series[0].pensionBase).toBeCloseTo(12049 * 1.02, 6);
    expect(series[0].contributionSource).toBe(SOURCE.FORECAST);
    expect(series[0].pensionSource).toBe(SOURCE.FORECAST);
  });

  it("prefers a forecast over cross-series approximation", () => {
    const records = mergeWageData(builtin, [{ year: 2026, contributionWage: 13000 }]);
    const series = buildWageSeries({
      records,
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].contributionWage).toBe(13000);
    expect(series[0].contributionSource).toBe(SOURCE.OVERRIDE);
    expect(series[0].pensionBase).toBeCloseTo(12049 * 1.02, 6);
    expect(series[0].pensionSource).toBe(SOURCE.FORECAST);
  });

  it("approximates from contribution when there is no pension anchor", () => {
    const records = mergeWageData([], [{ year: 2026, contributionWage: 12000 }]);
    const series = buildWageSeries({
      records,
      startYear: 2026,
      endYear: 2026,
      growthRate: 0.02,
      fallbackEnabled: true,
    });
    expect(series[0].pensionBase).toBe(12000);
    expect(series[0].pensionSource).toBe(SOURCE.APPROXIMATE);
  });
});

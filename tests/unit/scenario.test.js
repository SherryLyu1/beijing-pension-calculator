import { describe, it, expect } from "vitest";
import caseData from "../fixtures/golden-case.json";
import { calculateScenario } from "../../src/calculator/scenario.js";

describe("calculateScenario", () => {
  it("throws RangeError when lifeExpectancy is below retirementAge", () => {
    expect(() => calculateScenario({ ...caseData, lifeExpectancy: 59 })).toThrow(RangeError);
  });

  it("returns a pending result when wage data is missing and fallback is off", () => {
    const result = calculateScenario({ ...caseData, wageData: [], fallbackEnabled: false });

    expect(result.pending).toBe(true);
    expect(result.missingYears).toContain(2027);
    expect(result.annualRows).toEqual([]);
    expect(result.totalPension).toBeNull();
    expect(result.basicPension).toBeNull();
  });

  it("reports every pending year when only the pension base is missing", () => {
    const result = calculateScenario({
      ...caseData,
      fallbackEnabled: false,
      wageData: [
        { year: 2026, contributionWage: 10000, pensionBase: null },
        { year: 2027, contributionWage: 10000, pensionBase: null },
      ],
    });

    expect(result.pending).toBe(true);
    expect(result.missingYears).toContain(2027);
    expect(result.totalPension).toBeNull();
  });

  it("still throws when fallback is enabled but both series are absent", () => {
    expect(() => calculateScenario({ ...caseData, wageData: [] })).toThrow(
      "Missing wage data for 2027",
    );
  });

  it("wires historicalIndex into averageIndex and indexedWage", () => {
    const result = calculateScenario({ ...caseData, historicalIndex: 0.5 });
    expect(result.averageIndex).toBeCloseTo(20 / 35, 10);
    expect(result.indexedWage).toBeCloseTo(11029.284, 4);
  });

  it("wires overrides into the first forecast year", () => {
    const result = calculateScenario({
      ...caseData,
      overrides: [{ year: 2026, contributionWage: 13000, pensionBase: 13000 }],
    });
    const first = result.annualRows[0];
    expect(first.contributionWage).toBe(13260);
    expect(first.pensionBase).toBe(13260);
    expect(first.contributionSource).toBe("forecast");
    expect(first.pensionSource).toBe("forecast");
  });

  it("defaults historicalContribution to 0", () => {
    const result = calculateScenario({ ...caseData, historicalContribution: undefined });
    expect(result.totalInvestment).toBeCloseTo(result.futureContributionCost, 6);
  });
});

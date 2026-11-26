import { describe, it, expect } from "vitest";
import caseData from "../fixtures/golden-case.json";
import { calculateScenario } from "../../src/calculator/scenario.js";

describe("calculateScenario", () => {
  it("throws RangeError when lifeExpectancy is below retirementAge", () => {
    expect(() => calculateScenario({ ...caseData, lifeExpectancy: 59 })).toThrow(RangeError);
  });

  it("reports the first contribution year with missing wage data", () => {
    expect(() => calculateScenario({ ...caseData, wageData: [], fallbackEnabled: false })).toThrow(
      "Missing wage data for 2027",
    );
  });

  it("reports a contribution year missing only the pension base", () => {
    expect(() =>
      calculateScenario({
        ...caseData,
        fallbackEnabled: false,
        wageData: [
          { year: 2026, contributionWage: 10000, pensionBase: null },
          { year: 2027, contributionWage: 10000, pensionBase: null },
        ],
      }),
    ).toThrow("Missing wage data for 2027 (pensionBase)");
  });

  it("throws when the retirement-previous pension base is missing", () => {
    expect(() =>
      calculateScenario({
        ...caseData,
        birthYear: 1967,
        currentYear: 2026,
        retirementAge: 60,
        fallbackEnabled: false,
        wageData: [
          { year: 2026, contributionWage: 10000, pensionBase: null },
          { year: 2027, contributionWage: 10000, pensionBase: 10000 },
        ],
      }),
    ).toThrow("Missing pension base for retirement previous year");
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

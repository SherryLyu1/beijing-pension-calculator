import { describe, it, expect } from "vitest";
import caseData from "../fixtures/golden-case.json";
import { calculateScenario } from "../../src/calculator/scenario.js";

describe("golden case", () => {
  it("matches every intermediate and final value", () => {
    const result = calculateScenario(caseData);
    const e = caseData.expected;

    expect(result.currentAge).toBe(e.currentAge);
    expect(result.retirementYear).toBe(e.retirementYear);
    expect(result.futureYears).toBe(e.futureYears);
    expect(result.retirementPreviousYear).toBe(e.retirementPreviousYear);
    expect(result.retirementPreviousPensionBase).toBeCloseTo(e.pensionBase2050, 4);
    expect(result.sumFutureWages).toBeCloseTo(e.sumWages, 4);
    expect(result.futureAccountIncrease).toBeCloseTo(e.futureAccount, 4);
    expect(result.retirementAccountBalance).toBeCloseTo(e.retirementBalance, 4);
    expect(result.personalAccountPension).toBeCloseTo(e.personalAccountPension, 4);
    expect(result.averageIndex).toBeCloseTo(e.averageIndex, 10);
    expect(result.indexedWage).toBeCloseTo(e.indexedWage, 4);
    expect(result.basicPension).toBeCloseTo(e.basicPension, 4);
    expect(result.totalPension).toBeCloseTo(e.totalPension, 4);
    expect(result.futureContributionCost).toBeCloseTo(e.futureCost, 4);
    expect(result.totalInvestment).toBeCloseTo(e.totalInvestment, 4);
    expect(result.paybackYears).toBeCloseTo(e.paybackYears, 3);
    expect(result.minimumYears).toBe(e.minimumYears);
    expect(result.eligible).toBe(e.eligible);
  });
});

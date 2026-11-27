import { describe, it, expect } from "vitest";
import caseData from "../fixtures/employee-golden-case.json";
import { calculateScenario } from "../../src/calculator/scenario.js";

describe("employee golden case", () => {
  it("matches employee pension and split contribution costs", () => {
    const result = calculateScenario(caseData);
    const e = caseData.expected;

    expect(result.scheme).toBe("employee");
    expect(result.currentAge).toBe(e.currentAge);
    expect(result.retirementYear).toBe(e.retirementYear);
    expect(result.futureYears).toBe(e.futureYears);
    expect(result.totalContributionYears).toBe(e.totalContributionYears);
    expect(result.averageIndex).toBeCloseTo(e.averageIndex, 10);
    expect(result.retirementPreviousPensionBase).toBeCloseTo(e.retirementPreviousPensionBase, 6);
    expect(result.basicPension).toBeCloseTo(e.basicPension, 6);
    expect(result.futureAccountIncrease).toBeCloseTo(e.futureAccountIncrease, 6);
    expect(result.retirementAccountBalance).toBeCloseTo(e.retirementAccountBalance, 6);
    expect(result.personalAccountPension).toBeCloseTo(e.personalAccountPension, 6);
    expect(result.totalPension).toBeCloseTo(e.totalPension, 6);
    expect(result.futureContributionCost).toBeCloseTo(e.futurePersonalCost, 6);
    expect(result.futureEmployerCost).toBeCloseTo(e.futureEmployerCost, 6);
    expect(result.futureTotalContributionCost).toBeCloseTo(e.futureTotalCost, 6);
    expect(result.totalInvestment).toBeCloseTo(e.totalInvestment, 6);
    expect(result.paybackYears).toBeCloseTo(e.paybackYears, 6);
    expect(result.minimumYears).toBe(e.minimumYears);
    expect(result.eligible).toBe(e.eligible);
    expect(result.annualRows).toHaveLength(25);
    expect(result.annualRows[0].contributionBase).toBeCloseTo(12240, 6);
  });
});

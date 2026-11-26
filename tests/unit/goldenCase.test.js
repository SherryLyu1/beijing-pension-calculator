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
    expect(result.totalContributionYears).toBe(e.totalContributionYears);
    expect(result.paymentMonths).toBe(e.paymentMonths);
    expect(result.payoutYears).toBe(e.payoutYears);
    expect(result.futurePensionStatic).toBeCloseTo(e.futurePensionStatic, 4);
    expect(result.futureContributionCost).toBeCloseTo(e.futureCost, 4);
    expect(result.totalInvestment).toBeCloseTo(e.totalInvestment, 4);
    expect(result.paybackYears).toBeCloseTo(e.paybackYears, 6);
    expect(result.minimumYears).toBe(e.minimumYears);
    expect(result.eligible).toBe(e.eligible);

    expect(result.annualRows).toHaveLength(25);
    expect(result.annualRows[0].year).toBe(2027);
    expect(result.annualRows.at(-1).year).toBe(2051);
    const first = result.annualRows[0];
    expect(first.contributionWage).toBe(12240);
    expect(first.annualCost).toBeCloseTo(17625.6, 4);
    expect(first.annualAccountIncrease).toBeCloseTo(7050.24, 4);
    expect(first.contributionSource).toBe("forecast");
    expect(first.pensionSource).toBe("forecast");
  });
});

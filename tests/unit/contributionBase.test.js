import { describe, it, expect } from "vitest";
import { calculateContributionBase } from "../../src/calculator/contributionBase.js";

const baseInput = {
  contributionWage: 12000,
  coefficient: 0.6,
  currentMonthlyWage: 12000,
  wageGrowthRate: 0.02,
  currentYear: 2026,
};

describe("calculateContributionBase", () => {
  it("uses social wage times K for flexible employment", () => {
    const result = calculateContributionBase({
      ...baseInput,
      scheme: "flexible",
      year: 2027,
    });
    expect(result.base).toBe(7200);
    expect(result.index).toBe(0.6);
    expect(result.capped).toBe(false);
  });

  it("uses grown wage for employee and keeps it inside 60%-300%", () => {
    const result = calculateContributionBase({
      ...baseInput,
      scheme: "employee",
      contributionWage: 12240,
      year: 2027,
    });
    expect(result.index).toBeCloseTo(1, 10);
    expect(result.base).toBeCloseTo(12240, 10);
  });

  it("caps a low employee wage at 60% of social wage", () => {
    const result = calculateContributionBase({
      ...baseInput,
      scheme: "employee",
      contributionWage: 12240,
      currentMonthlyWage: 5000,
      year: 2027,
    });
    expect(result.index).toBe(0.6);
    expect(result.base).toBeCloseTo(7344, 10);
    expect(result.capped).toBe(true);
  });

  it("caps a high employee wage at 300% of social wage", () => {
    const result = calculateContributionBase({
      ...baseInput,
      scheme: "employee",
      contributionWage: 12240,
      currentMonthlyWage: 50000,
      year: 2027,
    });
    expect(result.index).toBe(3);
    expect(result.base).toBeCloseTo(36720, 10);
    expect(result.capped).toBe(true);
  });

  it("rejects missing employee wage and non-positive social wage", () => {
    expect(() =>
      calculateContributionBase({
        ...baseInput,
        scheme: "employee",
        currentMonthlyWage: null,
        year: 2027,
      }),
    ).toThrow(TypeError);
    expect(() =>
      calculateContributionBase({
        ...baseInput,
        scheme: "flexible",
        contributionWage: 0,
        year: 2027,
      }),
    ).toThrow(RangeError);
  });

  it("rejects a missing coefficient in flexible mode", () => {
    expect(() =>
      calculateContributionBase({
        ...baseInput,
        scheme: "flexible",
        coefficient: null,
        year: 2027,
      }),
    ).toThrow(TypeError);
  });
});

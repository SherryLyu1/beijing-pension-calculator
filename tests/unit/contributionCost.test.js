import { describe, it, expect } from "vitest";
import {
  calculateAnnualContributionCost,
  calculateAnnualContributions,
} from "../../src/calculator/contributionCost.js";

describe("calculateAnnualContributionCost", () => {
  it("computes the golden cost", () => {
    expect(calculateAnnualContributionCost(12000, 0.6)).toBeCloseTo(17280, 6);
  });
  it("scales with K", () => {
    expect(calculateAnnualContributionCost(12000, 1.0)).toBeCloseTo(28800, 6);
    expect(calculateAnnualContributionCost(12000, 2.0)).toBeCloseTo(57600, 6);
  });
});

describe("calculateAnnualContributions", () => {
  it("splits personal and employer annual contributions", () => {
    const result = calculateAnnualContributions(12000, {
      personalRate: 0.08,
      employerRate: 0.16,
    });
    expect(result.personal).toBeCloseTo(11520, 10);
    expect(result.employer).toBeCloseTo(23040, 10);
    expect(result.total).toBeCloseTo(34560, 10);
  });

  it("defaults employer rate to zero", () => {
    const result = calculateAnnualContributions(12000, { personalRate: 0.08 });
    expect(result.employer).toBe(0);
    expect(result.total).toBeCloseTo(11520, 10);
  });
});

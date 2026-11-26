import { describe, it, expect } from "vitest";
import { calculateAnnualContributionCost } from "../../src/calculator/contributionCost.js";

describe("calculateAnnualContributionCost", () => {
  it("computes the golden cost", () => {
    expect(calculateAnnualContributionCost(12000, 0.6)).toBeCloseTo(17280, 6);
  });
  it("scales with K", () => {
    expect(calculateAnnualContributionCost(12000, 1.0)).toBeCloseTo(28800, 6);
    expect(calculateAnnualContributionCost(12000, 2.0)).toBeCloseTo(57600, 6);
  });
});

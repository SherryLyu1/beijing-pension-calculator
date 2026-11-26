import { describe, it, expect } from "vitest";
import { getMinimumContributionYears } from "../../src/config/minimumContributionYears.js";
import { checkEligibility, calculatePaybackYears } from "../../src/calculator/eligibility.js";

describe("getMinimumContributionYears", () => {
  it.each([
    [2029, 15],
    [2030, 15.5],
    [2031, 16],
    [2035, 18],
    [2038, 19.5],
    [2039, 20],
    [2040, 20],
    [2051, 20],
  ])("returns %s -> %s", (year, expected) => {
    expect(getMinimumContributionYears(year)).toBe(expected);
  });

  it.each([2029.5, "2030", undefined])("throws for non-integer year %s", (year) => {
    expect(() => getMinimumContributionYears(year)).toThrow("retirementYear must be an integer");
  });
});

describe("checkEligibility", () => {
  it("fails below the minimum years", () => {
    expect(checkEligibility(19, 2051)).toEqual({
      minimumYears: 20,
      eligible: false,
    });
  });
  it("passes at the minimum years", () => {
    expect(checkEligibility(20, 2051)).toEqual({
      minimumYears: 20,
      eligible: true,
    });
  });
  it("uses the retirement-year minimum (2035)", () => {
    expect(checkEligibility(17.5, 2035)).toEqual({
      minimumYears: 18,
      eligible: false,
    });
  });
});

describe("calculatePaybackYears", () => {
  it("computes the golden payback", () => {
    expect(calculatePaybackYears(644553.25, 7748.39)).toBeCloseTo(6.9321, 3);
  });
  it("throws RangeError for non-positive monthly pension", () => {
    expect(() => calculatePaybackYears(100000, 0)).toThrow(RangeError);
    expect(() => calculatePaybackYears(100000, -1)).toThrow(
      "monthlyPension must be greater than 0",
    );
  });
});

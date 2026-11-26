import { describe, it, expect } from "vitest";
import { getMinimumContributionYears } from "../../src/config/minimumContributionYears.js";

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

import { describe, it, expect } from "vitest";
import { getMinimumContributionYears } from "../../src/config/minimumContributionYears.js";

describe("getMinimumContributionYears", () => {
  it.each([
    [2029, 15],
    [2030, 15.5],
    [2031, 16],
    [2035, 18],
    [2039, 20],
    [2051, 20],
  ])("returns %s -> %s", (year, expected) => {
    expect(getMinimumContributionYears(year)).toBe(expected);
  });
});

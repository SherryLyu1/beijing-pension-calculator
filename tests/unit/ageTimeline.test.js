import { describe, it, expect } from "vitest";
import { buildTimeline } from "../../src/calculator/ageTimeline.js";

describe("buildTimeline", () => {
  it("builds the golden timeline", () => {
    const result = buildTimeline({
      birthYear: 1991,
      retirementAge: 60,
      currentYear: 2026,
    });
    expect(result.currentAge).toBe(35);
    expect(result.retirementYear).toBe(2051);
    expect(result.futureYears).toBe(25);
    expect(result.startYear).toBe(2027);
    expect(result.retirementPreviousYear).toBe(2050);
    expect(result.years).toHaveLength(25);
    expect(result.years[0]).toBe(2027);
    expect(result.years.at(-1)).toBe(2051);
  });

  it("rejects non-integer retirement age", () => {
    expect(() =>
      buildTimeline({ birthYear: 1991, retirementAge: 60.5, currentYear: 2026 }),
    ).toThrow();
  });

  it("rejects retirement age not greater than current age", () => {
    expect(() =>
      buildTimeline({ birthYear: 1991, retirementAge: 35, currentYear: 2026 }),
    ).toThrow();
  });

  it("rejects retirement age outside 40-70", () => {
    expect(() =>
      buildTimeline({ birthYear: 1991, retirementAge: 39, currentYear: 2026 }),
    ).toThrow();
    expect(() =>
      buildTimeline({ birthYear: 1991, retirementAge: 71, currentYear: 2026 }),
    ).toThrow();
  });
});

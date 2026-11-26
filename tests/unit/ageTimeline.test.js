import { describe, it, expect } from "vitest";
import { buildTimeline } from "../../src/calculator/ageTimeline.js";

function expectThrows(fn, errorType, message) {
  expect(fn).toThrow(errorType);
  expect(fn).toThrow(message);
}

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
    expect(result.years).toHaveLength(result.futureYears);
    expect(result.years[0]).toBe(2027);
    expect(result.years.at(-1)).toBe(2051);
  });

  it("accepts the minimum retirement age 40", () => {
    const result = buildTimeline({ birthYear: 1991, retirementAge: 40, currentYear: 2026 });
    expect(result.currentAge).toBe(35);
    expect(result.retirementYear).toBe(2031);
    expect(result.futureYears).toBe(5);
    expect(result.years).toEqual([2027, 2028, 2029, 2030, 2031]);
    expect(result.years).toHaveLength(result.futureYears);
  });

  it("accepts the maximum retirement age 70", () => {
    const result = buildTimeline({ birthYear: 1991, retirementAge: 70, currentYear: 2026 });
    expect(result.retirementYear).toBe(2061);
    expect(result.futureYears).toBe(35);
    expect(result.years).toHaveLength(result.futureYears);
    expect(result.years.at(-1)).toBe(2061);
  });

  it("handles a one-year timeline", () => {
    const result = buildTimeline({ birthYear: 1966, retirementAge: 61, currentYear: 2026 });
    expect(result.currentAge).toBe(60);
    expect(result.retirementYear).toBe(2027);
    expect(result.futureYears).toBe(1);
    expect(result.startYear).toBe(2027);
    expect(result.retirementPreviousYear).toBe(2026);
    expect(result.years).toEqual([2027]);
    expect(result.years).toHaveLength(result.futureYears);
  });

  it.each(["2026", 2026.5, undefined])("rejects non-integer currentYear %s", (currentYear) => {
    expectThrows(
      () => buildTimeline({ birthYear: 1991, retirementAge: 60, currentYear }),
      TypeError,
      "currentYear must be an integer",
    );
  });

  it("rejects non-integer birthYear", () => {
    expectThrows(
      () => buildTimeline({ birthYear: 1991.5, retirementAge: 60, currentYear: 2026 }),
      TypeError,
      "birthYear must be an integer",
    );
  });

  it("rejects non-integer retirement age", () => {
    expectThrows(
      () => buildTimeline({ birthYear: 1991, retirementAge: 60.5, currentYear: 2026 }),
      TypeError,
      "retirementAge must be an integer",
    );
  });

  it("rejects retirement age outside 40-70", () => {
    for (const retirementAge of [39, 71]) {
      expectThrows(
        () => buildTimeline({ birthYear: 1991, retirementAge, currentYear: 2026 }),
        RangeError,
        "retirementAge must be 40-70",
      );
    }
  });

  it("rejects birthYear after currentYear", () => {
    expectThrows(
      () => buildTimeline({ birthYear: 2027, retirementAge: 60, currentYear: 2026 }),
      RangeError,
      "birthYear cannot be after currentYear",
    );
  });

  it("rejects retirement age not greater than current age even within 40-70", () => {
    expectThrows(
      () => buildTimeline({ birthYear: 1980, retirementAge: 40, currentYear: 2026 }),
      RangeError,
      "retirementAge must be greater than currentAge",
    );
  });

  it("rejects retirement age equal to current age", () => {
    expectThrows(
      () => buildTimeline({ birthYear: 1966, retirementAge: 60, currentYear: 2026 }),
      RangeError,
      "retirementAge must be greater than currentAge",
    );
  });
});

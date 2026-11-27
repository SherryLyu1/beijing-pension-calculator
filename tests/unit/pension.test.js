import { describe, it, expect } from "vitest";
import {
  calculateAnnualAccountIncrease,
  calculateAnnualPersonalAccountIncrease,
  calculateAverageContributionIndex,
  calculateBasicPension,
  calculatePersonalAccountPension,
  calculateTotalPension,
} from "../../src/calculator/pension.js";

describe("personal account increase", () => {
  it("computes the golden amount", () => {
    expect(calculateAnnualPersonalAccountIncrease(12000, 0.6)).toBeCloseTo(6912, 6);
    expect(calculateAnnualPersonalAccountIncrease(12000, 1.0)).toBeCloseTo(11520, 6);
    expect(calculateAnnualPersonalAccountIncrease(12000, 2.0)).toBeCloseTo(23040, 6);
  });
});

describe("annual account increase from contribution base", () => {
  it("computes the employee golden amount", () => {
    expect(calculateAnnualAccountIncrease(12000)).toBeCloseTo(11520, 10);
  });
});

describe("average contribution index", () => {
  it("weights historical and future years", () => {
    expect(calculateAverageContributionIndex(0.6, 10, 0.6, 25)).toBeCloseTo(0.6, 10);
    expect(calculateAverageContributionIndex(0.6, 10, 1.0, 25)).toBeCloseTo(0.8857142857, 8);
  });
  it("throws when total years are zero", () => {
    expect(() => calculateAverageContributionIndex(0.6, 0, 0.6, 0)).toThrow(RangeError);
    expect(() => calculateAverageContributionIndex(0.6, 0, 0.6, 0)).toThrow(
      "historicalYears + futureYears must be greater than 0",
    );
  });
});

describe("basic pension", () => {
  it("computes the golden amount", () => {
    expect(calculateBasicPension(19301.247, 0.6, 35)).toBeCloseTo(5404.34916, 6);
  });
});

describe("personal account pension and total", () => {
  it("computes the golden amounts", () => {
    expect(calculatePersonalAccountPension(325821.3003, 139)).toBeCloseTo(2344.03813165, 6);
    expect(calculateTotalPension(5404.34916, 2344.03813165)).toBeCloseTo(7748.38729165, 6);
  });
  it("throws when payment months are not positive", () => {
    expect(() => calculatePersonalAccountPension(100000, 0)).toThrow(RangeError);
    expect(() => calculatePersonalAccountPension(100000, 0)).toThrow(
      "paymentMonths must be greater than 0",
    );
    expect(() => calculatePersonalAccountPension(100000, -1)).toThrow(RangeError);
    expect(() => calculatePersonalAccountPension(100000, -1)).toThrow(
      "paymentMonths must be greater than 0",
    );
  });
});

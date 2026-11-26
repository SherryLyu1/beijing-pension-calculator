import { describe, it, expect } from "vitest";
import { validateInputs } from "../../src/calculator/validation.js";

const valid = {
  birthYear: 1991,
  retirementAge: 60,
  lifeExpectancy: 85,
  historicalYears: 10,
  historicalIndex: 0.6,
  accountBalance: 100000,
  historicalContribution: 80000,
  coefficient: 0.6,
  growthRate: 0.02,
  currentYear: 2026,
};

function hasError(result, fragment) {
  return result.errors.some((message) => message.includes(fragment));
}

describe("validateInputs", () => {
  it("accepts valid inputs", () => {
    expect(validateInputs(valid).ok).toBe(true);
  });

  it("rejects K below 60%", () => {
    expect(validateInputs({ ...valid, coefficient: 0.5 }).ok).toBe(false);
  });

  it("rejects retirement age above 70", () => {
    expect(validateInputs({ ...valid, retirementAge: 71 }).ok).toBe(false);
  });

  it("rejects life expectancy below retirement age", () => {
    expect(validateInputs({ ...valid, lifeExpectancy: 59 }).ok).toBe(false);
  });

  it("rejects negative account balance", () => {
    expect(validateInputs({ ...valid, accountBalance: -1 }).ok).toBe(false);
  });

  it.each([0.6, 3.0])("accepts coefficient boundary %s", (coefficient) => {
    expect(validateInputs({ ...valid, coefficient }).ok).toBe(true);
  });

  it.each([0, 0.2])("accepts growth rate boundary %s", (growthRate) => {
    expect(validateInputs({ ...valid, growthRate }).ok).toBe(true);
  });

  it.each([0.59, 3.01])("rejects coefficient out of range %s", (coefficient) => {
    expect(validateInputs({ ...valid, coefficient }).ok).toBe(false);
  });

  it.each([-0.01, 0.21])("rejects growth rate out of range %s", (growthRate) => {
    expect(validateInputs({ ...valid, growthRate }).ok).toBe(false);
  });

  it("rejects negative historicalYears", () => {
    expect(validateInputs({ ...valid, historicalYears: -1 }).ok).toBe(false);
  });

  it("rejects negative historicalIndex", () => {
    expect(validateInputs({ ...valid, historicalIndex: -0.1 }).ok).toBe(false);
  });

  it.each(["birthYear", "retirementAge", "lifeExpectancy", "currentYear"])(
    "rejects non-integer %s",
    (field) => {
      expect(validateInputs({ ...valid, [field]: valid[field] + 0.5 }).ok).toBe(false);
    },
  );

  it.each([39, 71])("rejects retirement age %s", (retirementAge) => {
    expect(validateInputs({ ...valid, retirementAge }).ok).toBe(false);
  });

  it.each([40, 70])("accepts retirement age boundary %s", (retirementAge) => {
    expect(validateInputs({ ...valid, retirementAge }).ok).toBe(true);
  });

  it("rejects retirement age not greater than current age", () => {
    const result = validateInputs({ ...valid, birthYear: 1980, retirementAge: 40 });
    expect(result.ok).toBe(false);
    expect(hasError(result, "退休年龄必须大于当前年龄")).toBe(true);
  });

  it("rejects life expectancy below retirement age with a dedicated message", () => {
    const result = validateInputs({ ...valid, lifeExpectancy: 59 });
    expect(hasError(result, "预期寿命必须大于等于退休年龄")).toBe(true);
  });

  it("rejects derived current age below 16", () => {
    const result = validateInputs({
      ...valid,
      birthYear: 2015,
      currentYear: 2026,
      retirementAge: 60,
    });
    expect(result.ok).toBe(false);
    expect(hasError(result, "当前年龄不能小于 16 岁")).toBe(true);
  });

  it("accepts missing historicalContribution (defaults to 0)", () => {
    const { historicalContribution, ...withoutHistoricalContribution } = valid;
    expect(historicalContribution).toBe(80000);
    expect(validateInputs(withoutHistoricalContribution).ok).toBe(true);
  });

  it("rejects a missing required field", () => {
    const { accountBalance, ...withoutBalance } = valid;
    expect(accountBalance).toBe(100000);
    expect(validateInputs(withoutBalance).ok).toBe(false);
  });

  it.each(["birthYear", "retirementAge", "lifeExpectancy", "historicalYears", "accountBalance"])(
    "rejects NaN %s",
    (field) => {
      expect(validateInputs({ ...valid, [field]: Number.NaN }).ok).toBe(false);
    },
  );
});

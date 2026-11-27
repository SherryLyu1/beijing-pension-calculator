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

function hasIssue(result, path, fragment) {
  return result.issues.some(
    (issue) =>
      JSON.stringify(issue.path) === JSON.stringify(path) && issue.message.includes(fragment),
  );
}

describe("validateInputs", () => {
  it("accepts valid inputs and returns merged value", () => {
    const result = validateInputs(valid);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toEqual([]);
    expect(result.value).toEqual(valid);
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

  it("rejects negative historicalContribution", () => {
    const result = validateInputs({ ...valid, historicalContribution: -1 });
    expect(result.ok).toBe(false);
    expect(result.issues[0].path).toEqual(["historicalContribution"]);
    expect(result.value).toBeNull();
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
    expect(hasIssue(result, ["retirementAge"], "退休年龄必须大于当前年龄")).toBe(true);
    expect(result.value).toBeNull();
  });

  it("rejects retirement age equal to current age", () => {
    const result = validateInputs({ ...valid, birthYear: 1986, retirementAge: 40 });
    expect(result.ok).toBe(false);
    expect(hasIssue(result, ["retirementAge"], "退休年龄必须大于当前年龄")).toBe(true);
  });

  it("reports the age cross-field message when retirement age is also below the allowed range", () => {
    const result = validateInputs({ ...valid, retirementAge: 35 });
    expect(result.ok).toBe(false);
    expect(hasError(result, "退休年龄必须大于当前年龄")).toBe(true);
    expect(hasIssue(result, ["retirementAge"], "退休年龄必须大于当前年龄")).toBe(true);
  });

  it("skips cross-field age checks when an age field is not numeric", () => {
    const result = validateInputs({ ...valid, retirementAge: "60" });
    expect(result.ok).toBe(false);
    expect(result.errors.some((message) => message.includes("退休年龄必须大于当前年龄"))).toBe(
      false,
    );
  });

  it("rejects life expectancy below retirement age with a dedicated message", () => {
    const result = validateInputs({ ...valid, lifeExpectancy: 59 });
    expect(hasError(result, "预期寿命必须大于等于退休年龄")).toBe(true);
    expect(hasIssue(result, ["lifeExpectancy"], "预期寿命必须大于等于退休年龄")).toBe(true);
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
    expect(hasIssue(result, ["birthYear"], "当前年龄不能小于 16 岁")).toBe(true);
  });

  it("accepts current age 16", () => {
    expect(validateInputs({ ...valid, birthYear: 2010 }).ok).toBe(true);
  });

  it("rejects current age 15", () => {
    expect(validateInputs({ ...valid, birthYear: 2011 }).ok).toBe(false);
  });

  it("rejects birth year later than current year with exactly one issue", () => {
    const result = validateInputs({ ...valid, birthYear: 2030, currentYear: 2026 });
    expect(result.ok).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.issues).toHaveLength(1);
    expect(result.errors[0]).toContain("出生年份不能晚于当前年份");
    expect(result.issues[0].path).toEqual(["birthYear"]);
    expect(result.issues[0].message).toContain("出生年份不能晚于当前年份");
  });

  it("collects multiple cross-field errors", () => {
    const result = validateInputs({
      ...valid,
      birthYear: 2015,
      currentYear: 2026,
      retirementAge: 60,
      lifeExpectancy: 59,
    });
    expect(result.ok).toBe(false);
    expect(result.errors).toHaveLength(2);
    expect(hasError(result, "当前年龄不能小于 16 岁")).toBe(true);
    expect(hasError(result, "预期寿命必须大于等于退休年龄")).toBe(true);
    expect(hasIssue(result, ["birthYear"], "当前年龄不能小于 16 岁")).toBe(true);
    expect(hasIssue(result, ["lifeExpectancy"], "预期寿命必须大于等于退休年龄")).toBe(true);
  });

  it("defaults missing historicalContribution to 0 in value", () => {
    const input = { ...valid };
    delete input.historicalContribution;
    const result = validateInputs(input);
    expect(result.ok).toBe(true);
    expect(result.value.historicalContribution).toBe(0);
  });

  it("preserves unknown fields such as wageData/overrides in value", () => {
    const wageData = [{ year: 2025, value: 1 }];
    const overrides = [{ year: 2026, value: 2 }];
    const result = validateInputs({ ...valid, wageData, overrides });
    expect(result.ok).toBe(true);
    expect(result.value.wageData).toEqual(wageData);
    expect(result.value.overrides).toEqual(overrides);
    expect(result.value.historicalContribution).toBe(80000);
  });

  it("returns localized issues with paths and null value on schema failure", () => {
    const input = { ...valid };
    delete input.accountBalance;
    const result = validateInputs(input);
    expect(result.ok).toBe(false);
    expect(result.value).toBeNull();
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.issues[0].path).toEqual(["accountBalance"]);
    expect(result.issues[0].message).toMatch(/[一-龥]/);
    expect(result.errors).toEqual(result.issues.map((issue) => issue.message));
  });

  it.each(["birthYear", "retirementAge", "lifeExpectancy", "historicalYears", "accountBalance"])(
    "rejects NaN %s",
    (field) => {
      expect(validateInputs({ ...valid, [field]: Number.NaN }).ok).toBe(false);
    },
  );

  it("rejects a start contribution year later than the current year", () => {
    const result = validateInputs({ ...valid, startContributionYear: 2027 });

    expect(result.ok).toBe(false);
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0].path).toEqual(["startContributionYear"]);
    expect(result.issues[0].message).toContain("不能晚于当前年份");
  });

  it("rejects a non-integer start contribution year", () => {
    const result = validateInputs({ ...valid, startContributionYear: 2020.5 });

    expect(result.ok).toBe(false);
    expect(result.issues[0].path).toEqual(["startContributionYear"]);
  });

  it("warns when the start contribution year is before the birth year", () => {
    const result = validateInputs({ ...valid, startContributionYear: 1980 });

    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0].path).toEqual(["startContributionYear"]);
    expect(result.warnings[0].message).toContain("早于出生年份");
  });

  it("warns when historical years exceed the available window", () => {
    const result = validateInputs({
      ...valid,
      startContributionYear: 2020,
      historicalYears: 10,
    });

    expect(result.ok).toBe(true);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0].message).toContain("超过开始缴费年份至今");
  });

  it("allows historical years within the available window plus the current year", () => {
    const result = validateInputs({
      ...valid,
      startContributionYear: 2020,
      historicalYears: 7,
    });

    expect(result.ok).toBe(true);
    expect(result.warnings).toEqual([]);
  });

  it("does not warn when the start contribution year is absent", () => {
    const result = validateInputs(valid);

    expect(result.ok).toBe(true);
    expect(result.warnings).toEqual([]);
  });

  it("reports a schema error instead of throwing for a non-object input", () => {
    const result = validateInputs(null);

    expect(result.ok).toBe(false);
    expect(result.value).toBeNull();
    expect(result.warnings).toEqual([]);
  });

  it("requires coefficient in flexible mode", () => {
    const input = { ...valid, scheme: "flexible" };
    delete input.coefficient;
    const result = validateInputs(input);
    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.path[0] === "coefficient")).toBe(true);
  });

  it("accepts employee mode with wage inputs and no coefficient", () => {
    const input = {
      ...valid,
      scheme: "employee",
      currentMonthlyWage: 12000,
      wageGrowthRate: 0.02,
    };
    delete input.coefficient;
    const result = validateInputs(input);
    expect(result.ok).toBe(true);
    expect(result.value.scheme).toBe("employee");
    expect(result.value.currentMonthlyWage).toBe(12000);
  });

  it("requires current wage in employee mode", () => {
    const result = validateInputs({
      ...valid,
      scheme: "employee",
      currentMonthlyWage: null,
      wageGrowthRate: 0.02,
    });
    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.path[0] === "currentMonthlyWage")).toBe(true);
  });

  it("rejects wage growth rate outside 0%-20%", () => {
    const result = validateInputs({
      ...valid,
      scheme: "employee",
      currentMonthlyWage: 12000,
      wageGrowthRate: 0.21,
    });
    expect(result.ok).toBe(false);
  });

  it("requires wage growth rate in employee mode", () => {
    const result = validateInputs({
      ...valid,
      scheme: "employee",
      currentMonthlyWage: 12000,
      wageGrowthRate: null,
    });
    expect(result.ok).toBe(false);
    expect(result.issues.some((issue) => issue.path[0] === "wageGrowthRate")).toBe(true);
  });

  it("rejects Infinity in a numeric field", () => {
    const result = validateInputs({ ...valid, accountBalance: Infinity });
    expect(result.ok).toBe(false);
    expect(result.issues[0].path).toEqual(["accountBalance"]);
  });
});

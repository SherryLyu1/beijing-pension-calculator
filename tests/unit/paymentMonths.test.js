import { describe, it, expect } from "vitest";
import { getPaymentMonths, PAYMENT_MONTHS } from "../../src/config/paymentMonths.js";
import { MODEL_CONFIG } from "../../src/config/modelConfig.js";

describe("getPaymentMonths", () => {
  it.each([
    [40, 233],
    [45, 216],
    [50, 195],
    [55, 170],
    [60, 139],
    [65, 101],
    [70, 56],
  ])("returns %s -> %s", (age, expected) => {
    expect(getPaymentMonths(age)).toBe(expected);
  });

  it.each([39, 71, 60.5])("throws for unsupported age %s", (age) => {
    expect(() => getPaymentMonths(age)).toThrow("Unsupported retirement age");
  });

  it.each(["constructor", "60", undefined])(
    "rejects non-integer input %s before table lookup",
    (age) => {
      expect(() => getPaymentMonths(age)).toThrow("Unsupported retirement age");
    },
  );
});

describe("PAYMENT_MONTHS table", () => {
  it("covers every integer age from 40 to 70", () => {
    const ages = Object.keys(PAYMENT_MONTHS).map(Number);
    expect(ages).toEqual(Array.from({ length: 31 }, (_, i) => 40 + i));
    expect(ages).toHaveLength(31);
  });

  it("matches the configured retirement age range", () => {
    const ages = Object.keys(PAYMENT_MONTHS).map(Number);
    const expected = Array.from(
      { length: MODEL_CONFIG.retirementAgeMax - MODEL_CONFIG.retirementAgeMin + 1 },
      (_, i) => MODEL_CONFIG.retirementAgeMin + i,
    );
    expect(ages).toEqual(expected);
  });

  it("decreases strictly as retirement age rises", () => {
    for (let age = 41; age <= 70; age += 1) {
      expect(PAYMENT_MONTHS[age]).toBeLessThan(PAYMENT_MONTHS[age - 1]);
    }
  });
});

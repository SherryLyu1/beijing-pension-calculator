import { describe, it, expect } from "vitest";
import { getPaymentMonths } from "../../src/config/paymentMonths.js";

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
});

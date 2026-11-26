import { describe, it, expect } from "vitest";
import { formatCurrency, formatNumber, formatYears } from "../../src/utils/format.js";

describe("formatCurrency", () => {
  it("formats yuan with two decimals and thousands separators", () => {
    const text = formatCurrency(7748.387);

    expect(text).toContain("7,748.39");
  });

  it("returns a dash for missing or non-finite values", () => {
    expect(formatCurrency(null)).toBe("—");
    expect(formatCurrency(undefined)).toBe("—");
    expect(formatCurrency(Number.NaN)).toBe("—");
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe("—");
  });
});

describe("formatNumber", () => {
  it("respects the requested precision", () => {
    expect(formatNumber(1234.567, 1)).toBe("1,234.6");
    expect(formatNumber(35, 0)).toBe("35");
    expect(formatNumber(0.6, 2)).toBe("0.60");
    expect(formatNumber(2051, 0, { useGrouping: false })).toBe("2051");
  });

  it("returns a dash for missing or non-finite values", () => {
    expect(formatNumber(null)).toBe("—");
    expect(formatNumber(Number.NaN, 2)).toBe("—");
    expect(formatNumber(Number.NEGATIVE_INFINITY)).toBe("—");
  });
});

describe("formatYears", () => {
  it("keeps at least one decimal and preserves two-decimal years", () => {
    expect(formatYears(35)).toBe("35.0");
    expect(formatYears(17.5)).toBe("17.5");
    expect(formatYears(17.95)).toBe("17.95");
  });

  it("rounds only beyond four decimals", () => {
    expect(formatYears(17.12345)).toBe("17.1235");
  });

  it("returns a dash for missing or non-finite values", () => {
    expect(formatYears(null)).toBe("—");
    expect(formatYears(Number.NaN)).toBe("—");
    expect(formatYears(Number.POSITIVE_INFINITY)).toBe("—");
  });
});

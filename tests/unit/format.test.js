import { describe, it, expect } from "vitest";
import { formatCurrency, formatNumber, formatPercent } from "../../src/utils/format.js";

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

describe("formatPercent", () => {
  it("converts a decimal ratio to a percentage", () => {
    expect(formatPercent(0.6)).toBe("60.00%");
    expect(formatPercent(0.6, 1)).toBe("60.0%");
    expect(formatPercent(0.1234, 2)).toBe("12.34%");
  });

  it("returns a dash for missing or non-finite values", () => {
    expect(formatPercent(null)).toBe("—");
    expect(formatPercent(Number.NaN)).toBe("—");
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe("—");
  });
});

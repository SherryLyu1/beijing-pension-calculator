import { describe, it, expect } from "vitest";
import {
  SCHEME,
  SCHEME_CONFIG,
  getSchemeConfig,
  normalizeScheme,
} from "../../src/config/schemeConfig.js";

describe("schemeConfig", () => {
  it("defines flexible and employee rates", () => {
    expect(SCHEME_CONFIG.flexible.personalContributionRate).toBe(0.2);
    expect(SCHEME_CONFIG.flexible.employerContributionRate).toBe(0);
    expect(SCHEME_CONFIG.employee.personalContributionRate).toBe(0.08);
    expect(SCHEME_CONFIG.employee.employerContributionRate).toBe(0.16);
    expect(SCHEME_CONFIG.employee.accountAllocationRate).toBe(0.08);
  });

  it("normalizes unknown schemes to flexible", () => {
    expect(normalizeScheme("employee")).toBe(SCHEME.EMPLOYEE);
    expect(normalizeScheme("other")).toBe(SCHEME.FLEXIBLE);
    expect(normalizeScheme(undefined)).toBe(SCHEME.FLEXIBLE);
    expect(getSchemeConfig("employee").label).toBe("职工养老");
  });
});

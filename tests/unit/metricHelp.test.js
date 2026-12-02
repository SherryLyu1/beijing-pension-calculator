import { describe, it, expect } from "vitest";
import { METRIC_HELP, METRIC_HELP_IDS, getMetricHelp } from "../../src/config/metricHelp.js";
import { getPolicySource } from "../../src/config/policySources.js";

const EXPECTED_METRICS = [
  "averageIndex",
  "indexedWage",
  "basicPension",
  "personalAccountPension",
  "totalInvestment",
  "paybackYears",
  "staticPension",
];

describe("metricHelp", () => {
  it("covers the seven result metrics in display order", () => {
    expect(METRIC_HELP_IDS).toEqual(EXPECTED_METRICS);
  });

  it("has a summary and paragraphs for every metric", () => {
    for (const key of EXPECTED_METRICS) {
      const help = METRIC_HELP[key];

      expect(help.summary.trim(), key).not.toBe("");
      expect(help.paragraphs.length, key).toBeGreaterThan(0);
      expect(
        help.paragraphs.every((text) => typeof text === "string" && text.trim() !== ""),
        key,
      ).toBe(true);
    }
  });

  it("only references known policy sources", () => {
    for (const key of EXPECTED_METRICS) {
      for (const sourceId of METRIC_HELP[key].sourceIds) {
        expect(getPolicySource(sourceId), `${key} -> ${sourceId}`).not.toBeNull();
      }
    }
  });

  it("does not hardcode URLs or source ids in copy", () => {
    for (const key of EXPECTED_METRICS) {
      for (const text of METRIC_HELP[key].paragraphs) {
        expect(text, key).not.toMatch(/https?:\/\//);
        expect(text, key).not.toMatch(/\bS0\d\b/);
      }
    }
  });

  it("is frozen and resolves known metrics only", () => {
    expect(Object.isFrozen(METRIC_HELP)).toBe(true);
    for (const key of EXPECTED_METRICS) {
      expect(Object.isFrozen(METRIC_HELP[key]), key).toBe(true);
      expect(getMetricHelp(key), key).toBe(METRIC_HELP[key]);
    }
    expect(getMetricHelp("unknownMetric")).toBeNull();
  });
});

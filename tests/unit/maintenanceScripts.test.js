import { describe, it, expect, vi } from "vitest";
import { classifySourceStatus, checkSources } from "../../scripts/check-sources.mjs";
import { isDataStale, latestWageYear } from "../../scripts/check-data-freshness.mjs";

describe("classifySourceStatus", () => {
  it.each([
    [200, "ok"],
    [301, "ok"],
    [403, "warn"],
    [429, "warn"],
    [404, "fail"],
    [500, "fail"],
  ])("classifies %s as %s", (status, outcome) => {
    expect(classifySourceStatus(status)).toBe(outcome);
  });
});

describe("checkSources", () => {
  it("reports ok, warning and failure outcomes without failing on 403", async () => {
    const responses = new Map([
      ["https://example.com/ok", 200],
      ["https://example.com/warn", 403],
      ["https://example.com/fail", 404],
    ]);
    const fetchImpl = vi.fn(async (url) => ({ status: responses.get(url) }));
    const result = await checkSources({
      sources: [
        { id: "S01", url: "https://example.com/ok" },
        { id: "S02", url: "https://example.com/warn" },
        { id: "S03", url: "https://example.com/fail" },
      ],
      fetchImpl,
    });

    expect(result.results.map((item) => item.outcome)).toEqual(["ok", "warn", "fail"]);
    expect(result.warnings).toBe(1);
    expect(result.failures).toBe(1);
  });

  it("treats network errors as failures", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("timeout");
    });
    const result = await checkSources({
      sources: [{ id: "S01", url: "https://example.com/timeout" }],
      fetchImpl,
    });

    expect(result.failures).toBe(1);
    expect(result.results[0].error).toContain("timeout");
  });
});

describe("check-data-freshness", () => {
  it.each([
    [2025, 2026, false],
    [2025, 2027, true],
    [2024, 2026, true],
  ])("isDataStale(%s, %s) is %s", (latest, current, expected) => {
    expect(isDataStale(latest, current)).toBe(expected);
  });

  it("returns the latest wage year", () => {
    expect(latestWageYear([{ year: 2023 }, { year: 2025 }, { year: 2024 }])).toBe(2025);
  });
});

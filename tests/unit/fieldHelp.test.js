import { describe, it, expect } from "vitest";
import { FIELD_HELP, FIELD_HELP_IDS, getFieldHelp } from "../../src/config/fieldHelp.js";
import { getPolicySource } from "../../src/config/policySources.js";

/** 与 UX-001 字段矩阵保持一致；顺序即页面出现顺序。 */
const EXPECTED_FIELDS = [
  "birthYear",
  "startContributionYear",
  "retirementAge",
  "lifeExpectancy",
  "historicalYears",
  "historicalIndex",
  "accountBalance",
  "historicalContribution",
  "coefficient",
  "currentMonthlyWage",
  "wageGrowthRate",
  "growthRate",
];

describe("fieldHelp", () => {
  it("covers every input field exactly once", () => {
    expect(FIELD_HELP_IDS).toEqual(EXPECTED_FIELDS);
    expect(new Set(FIELD_HELP_IDS).size).toBe(EXPECTED_FIELDS.length);
  });

  it("has a summary and at least one paragraph for every field", () => {
    for (const field of EXPECTED_FIELDS) {
      const help = FIELD_HELP[field];

      expect(typeof help.summary, field).toBe("string");
      expect(help.summary.trim(), field).not.toBe("");
      expect(Array.isArray(help.paragraphs), field).toBe(true);
      expect(help.paragraphs.length, field).toBeGreaterThan(0);
      expect(
        help.paragraphs.every((text) => typeof text === "string" && text.trim() !== ""),
        field,
      ).toBe(true);
    }
  });

  it("references only known policy sources", () => {
    for (const field of EXPECTED_FIELDS) {
      const help = FIELD_HELP[field];

      expect(Array.isArray(help.sourceIds), field).toBe(true);
      expect(Array.isArray(help.entrySourceIds), field).toBe(true);
      for (const id of [...help.sourceIds, ...help.entrySourceIds]) {
        expect(getPolicySource(id), `${field} -> ${id}`).not.toBeNull();
      }
    }
  });

  it("keeps URLs and source ids out of the copy", () => {
    for (const field of EXPECTED_FIELDS) {
      for (const text of FIELD_HELP[field].paragraphs) {
        expect(text, field).not.toMatch(/https?:\/\//);
        expect(text, field).not.toMatch(/\bS0\d\b/);
      }
    }
  });

  it("uses action-oriented summaries for factual fields", () => {
    expect(FIELD_HELP.birthYear.summary).toBe("怎么填？");
    expect(FIELD_HELP.retirementAge.summary).toBe("怎么查？");
    expect(FIELD_HELP.lifeExpectancy.summary).toBe("填多少？");
    expect(FIELD_HELP.lifeExpectancy.paragraphs.join("")).toContain("70–90");
  });

  it("is frozen and resolves known fields only", () => {
    expect(Object.isFrozen(FIELD_HELP)).toBe(true);

    for (const field of EXPECTED_FIELDS) {
      const help = FIELD_HELP[field];

      expect(Object.isFrozen(help), field).toBe(true);
      expect(Object.isFrozen(help.paragraphs), field).toBe(true);
      expect(Object.isFrozen(help.sourceIds), field).toBe(true);
      expect(Object.isFrozen(help.entrySourceIds), field).toBe(true);
      expect(getFieldHelp(field), field).toBe(help);
    }

    expect(getFieldHelp("unknownField")).toBeNull();
  });
});

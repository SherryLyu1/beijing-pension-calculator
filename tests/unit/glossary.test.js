import { describe, it, expect } from "vitest";
import { GLOSSARY, GLOSSARY_IDS, getGlossaryTerm } from "../../src/config/glossary.js";

/** 与 UX-001 计划中的 8 个术语保持一致；顺序即展示顺序。 */
const EXPECTED_TERMS = [
  "contributionBase",
  "contributionIndex",
  "pensionBase",
  "accountBalance",
  "coefficient",
  "growthRate",
  "minimumYears",
  "paybackYears",
];

describe("glossary", () => {
  it("contains the eight planned terms in display order", () => {
    expect(GLOSSARY_IDS).toEqual(EXPECTED_TERMS);
    expect(new Set(GLOSSARY_IDS).size).toBe(EXPECTED_TERMS.length);
  });

  it("has a unique Chinese term and a definition for every entry", () => {
    const terms = EXPECTED_TERMS.map((id) => GLOSSARY[id].term);

    expect(new Set(terms).size).toBe(terms.length);
    for (const id of EXPECTED_TERMS) {
      expect(typeof GLOSSARY[id].term, id).toBe("string");
      expect(GLOSSARY[id].term.trim(), id).not.toBe("");
      expect(typeof GLOSSARY[id].definition, id).toBe("string");
      expect(GLOSSARY[id].definition.trim(), id).not.toBe("");
    }
  });

  it("keeps URLs out of the definitions", () => {
    for (const id of EXPECTED_TERMS) {
      expect(GLOSSARY[id].definition, id).not.toMatch(/https?:\/\//);
    }
  });

  it("is frozen and resolves known terms only", () => {
    expect(Object.isFrozen(GLOSSARY)).toBe(true);

    for (const id of EXPECTED_TERMS) {
      expect(Object.isFrozen(GLOSSARY[id]), id).toBe(true);
      expect(getGlossaryTerm(id), id).toBe(GLOSSARY[id]);
    }

    expect(getGlossaryTerm("unknownTerm")).toBeNull();
  });
});

import { describe, it, expect, beforeEach } from "vitest";
import {
  SCHEMA_VERSION,
  defaultState,
  saveState,
  loadState,
  exportState,
  importState,
  clearState,
} from "../../src/data/storage.js";

const KEY = "pension-state";

const baseState = {
  inputs: { birthYear: 1991 },
  wageOverrides: [],
  growthRate: 0.02,
};

beforeEach(() => {
  localStorage.clear();
});

describe("SCHEMA_VERSION", () => {
  it("is 3", () => {
    expect(SCHEMA_VERSION).toBe(3);
  });
});

describe("defaultState", () => {
  it("returns the default state", () => {
    expect(defaultState()).toEqual({
      schemaVersion: 3,
      inputs: {},
      wageOverrides: [],
      growthRate: 0.02,
    });
  });

  it("returns a fresh object on every call", () => {
    const first = defaultState();
    const second = defaultState();
    expect(second).not.toBe(first);
    expect(second.inputs).not.toBe(first.inputs);
    expect(second.wageOverrides).not.toBe(first.wageOverrides);
  });
});

describe("saveState/loadState", () => {
  it("round-trips inputs and overrides", () => {
    saveState({
      inputs: { birthYear: 1991, coefficient: 1.2 },
      wageOverrides: [{ year: 2026, contributionWage: 13000, remark: "自定义" }],
      growthRate: 0.03,
    });

    const loaded = loadState();
    expect(loaded.schemaVersion).toBe(3);
    expect(loaded.inputs).toEqual({ birthYear: 1991, coefficient: 1.2 });
    expect(loaded.wageOverrides).toEqual([
      { year: 2026, contributionWage: 13000, remark: "自定义" },
    ]);
    expect(loaded.growthRate).toBe(0.03);
  });

  it("adds schemaVersion and a valid ISO savedAt when saving", () => {
    saveState(baseState);

    const stored = JSON.parse(localStorage.getItem(KEY));
    expect(stored.schemaVersion).toBe(3);
    expect(typeof stored.savedAt).toBe("string");
    expect(new Date(stored.savedAt).toISOString()).toBe(stored.savedAt);
  });

  it("fills omitted fields with defaults", () => {
    saveState({});

    expect(loadState()).toMatchObject({
      schemaVersion: 3,
      inputs: {},
      wageOverrides: [],
      growthRate: 0.02,
    });
  });

  it("strips unknown top-level fields", () => {
    saveState({ ...baseState, forecast: { total: 1 } });

    expect(loadState()).not.toHaveProperty("forecast");
    expect(JSON.parse(localStorage.getItem(KEY))).not.toHaveProperty("forecast");
  });

  it("preserves unknown keys inside inputs", () => {
    saveState({
      ...baseState,
      inputs: { birthYear: 1991, note: "备注", nested: { a: 1 } },
    });

    expect(loadState().inputs).toEqual({
      birthYear: 1991,
      note: "备注",
      nested: { a: 1 },
    });
  });

  it("loads a stored partial state normalized with defaults", () => {
    localStorage.setItem(KEY, JSON.stringify({ schemaVersion: 3 }));

    expect(loadState()).toEqual(defaultState());
  });

  it("throws a clear error and stores nothing for an invalid state", () => {
    expect(() => saveState({ growthRate: 0.5 })).toThrow(/无法保存/);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("throws for a non-object state", () => {
    expect(() => saveState(null)).toThrow(/状态必须是对象/);
    expect(() => saveState([])).toThrow(/状态必须是对象/);
  });
});

describe("loadState fallbacks", () => {
  it("returns the default state when nothing is stored", () => {
    expect(loadState()).toEqual(defaultState());
  });

  it("returns the default state for invalid JSON", () => {
    localStorage.setItem(KEY, "{not valid json");

    expect(loadState()).toEqual(defaultState());
  });

  it("returns the default state for an incompatible schema version", () => {
    localStorage.setItem(KEY, JSON.stringify({ schemaVersion: 1, ...baseState }));

    expect(loadState()).toEqual(defaultState());
  });

  it("returns the default state for an invalid shape", () => {
    localStorage.setItem(KEY, JSON.stringify({ schemaVersion: 3, growthRate: 1 }));

    expect(loadState()).toEqual(defaultState());
  });

  it("returns the default state for non-object JSON", () => {
    localStorage.setItem(KEY, "null");

    expect(loadState()).toEqual(defaultState());
  });
});

describe("exportState/importState", () => {
  it("exports pretty JSON with schemaVersion and savedAt", () => {
    const json = exportState(baseState);
    const parsed = JSON.parse(json);

    expect(json).toContain("\n");
    expect(parsed.schemaVersion).toBe(3);
    expect(typeof parsed.savedAt).toBe("string");
    expect(new Date(parsed.savedAt).toISOString()).toBe(parsed.savedAt);
    expect(parsed.inputs).toEqual(baseState.inputs);
    expect(parsed.wageOverrides).toEqual([]);
    expect(parsed.growthRate).toBe(0.02);
  });

  it("keeps an existing savedAt when exporting", () => {
    const savedAt = "2026-01-02T03:04:05.000Z";

    expect(JSON.parse(exportState({ ...baseState, savedAt })).savedAt).toBe(savedAt);
  });

  it("throws when exporting a non-object state", () => {
    expect(() => exportState(null)).toThrow(/状态必须是对象/);
  });

  it("round-trips through export and import", () => {
    const json = exportState({
      inputs: { birthYear: 1991, unknownKey: "保留" },
      wageOverrides: [{ year: 2026, pensionBase: 13000, updatedAt: "2026-01-01" }],
      growthRate: 0.05,
    });

    const imported = importState(json);
    expect(imported.schemaVersion).toBe(3);
    expect(imported.savedAt).toBe(JSON.parse(json).savedAt);
    expect(imported.inputs).toEqual({ birthYear: 1991, unknownKey: "保留" });
    expect(imported.wageOverrides).toEqual([
      { year: 2026, pensionBase: 13000, updatedAt: "2026-01-01" },
    ]);
    expect(imported.growthRate).toBe(0.05);
  });

  it("strips unknown top-level fields when importing", () => {
    const json = JSON.stringify({
      schemaVersion: 3,
      inputs: {},
      wageOverrides: [],
      growthRate: 0.02,
      forecast: { total: 1 },
    });

    expect(importState(json)).not.toHaveProperty("forecast");
  });

  it("imports a full valid state", () => {
    const json = JSON.stringify({
      schemaVersion: 3,
      inputs: { birthYear: 1991 },
      wageOverrides: [],
      growthRate: 0.03,
    });

    expect(importState(json)).toEqual({
      schemaVersion: 3,
      inputs: { birthYear: 1991 },
      wageOverrides: [],
      growthRate: 0.03,
    });
  });

  it("rejects an import with no fields beyond schemaVersion", () => {
    expect(() => importState('{"schemaVersion":3}')).toThrow(/数据格式无效/);
  });

  it.each([
    ["inputs", { schemaVersion: 3, wageOverrides: [], growthRate: 0.02 }],
    ["wageOverrides", { schemaVersion: 3, inputs: {}, growthRate: 0.02 }],
    ["growthRate", { schemaVersion: 3, inputs: {}, wageOverrides: [] }],
  ])("rejects an import missing %s", (field, state) => {
    expect(() => importState(JSON.stringify(state))).toThrow(/数据格式无效/);
    expect(() => importState(JSON.stringify(state))).toThrow(new RegExp(field));
  });

  it("throws a Chinese error for invalid JSON", () => {
    expect(() => importState("{oops")).toThrow(/不是有效的 JSON/);
  });

  it("throws a Chinese error for an incompatible schema version", () => {
    expect(() => importState(JSON.stringify({ schemaVersion: 2 }))).toThrow(/不兼容的数据版本/);
  });

  it("throws a Chinese error for an invalid shape", () => {
    expect(() => importState(JSON.stringify({ schemaVersion: 3, wageOverrides: "nope" }))).toThrow(
      /数据格式无效/,
    );
  });

  it("throws a Chinese error for non-object JSON", () => {
    expect(() => importState("null")).toThrow(/数据格式无效/);
  });
});

describe("wage override validation", () => {
  it("rejects duplicate override years", () => {
    expect(() =>
      saveState({
        wageOverrides: [
          { year: 2026, contributionWage: 10000 },
          { year: 2026, pensionBase: 11000 },
        ],
      }),
    ).toThrow(/不能重复/);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("rejects duplicate override years when importing", () => {
    const json = JSON.stringify({
      schemaVersion: 3,
      inputs: {},
      wageOverrides: [
        { year: 2026, contributionWage: 10000 },
        { year: 2026, pensionBase: 11000 },
      ],
      growthRate: 0.02,
    });

    expect(() => importState(json)).toThrow(/不能重复/);
  });

  it.each([
    { year: 2026, contributionWage: 12000 },
    { year: 2026, pensionBase: 12000 },
    { year: 2026, contributionWage: 12000, pensionBase: null },
    { year: 2026, contributionWage: null, pensionBase: 12000 },
  ])("accepts an override with at least one positive value (%o)", (override) => {
    expect(() => saveState({ wageOverrides: [override] })).not.toThrow();
    expect(loadState().wageOverrides).toEqual([override]);
  });

  it.each([{ year: 2026 }, { year: 2026, contributionWage: null, pensionBase: null }])(
    "rejects an override with no positive value (%o)",
    (override) => {
      expect(() => saveState({ wageOverrides: [override] })).toThrow(/至少填写一项正数/);
      expect(localStorage.getItem(KEY)).toBeNull();
    },
  );

  it.each([0, -1])("rejects a non-positive contribution wage %s", (contributionWage) => {
    expect(() => saveState({ wageOverrides: [{ year: 2026, contributionWage }] })).toThrow(
      /无法保存/,
    );
  });

  it("rejects a non-integer year", () => {
    expect(() => saveState({ wageOverrides: [{ year: 2026.5, contributionWage: 12000 }] })).toThrow(
      /无法保存/,
    );
  });

  it("rejects overrides that are not an array", () => {
    expect(() => saveState({ wageOverrides: {} })).toThrow(/无法保存/);
  });
});

describe("growthRate validation", () => {
  it.each([0, 0.2])("accepts the boundary value %s", (growthRate) => {
    expect(() => saveState({ growthRate })).not.toThrow();
    expect(loadState().growthRate).toBe(growthRate);
  });

  it.each([-0.01, 0.2001, Number.NaN, 1])("rejects the out-of-bounds value %s", (growthRate) => {
    expect(() => saveState({ growthRate })).toThrow(/无法保存/);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("defaults to 0.02 when omitted", () => {
    saveState({});

    expect(loadState().growthRate).toBe(0.02);
  });
});

describe("clearState", () => {
  it("removes the stored state", () => {
    saveState(baseState);
    expect(localStorage.getItem(KEY)).not.toBeNull();

    clearState();

    expect(localStorage.getItem(KEY)).toBeNull();
    expect(loadState()).toEqual(defaultState());
  });

  it("is safe when nothing is stored", () => {
    expect(() => clearState()).not.toThrow();
  });
});

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  defaultState,
  saveState,
  loadState,
  exportState,
  importState,
  clearState,
  validateWageOverride,
} from "../../src/data/storage.js";

const KEY = STORAGE_KEY;

const baseState = {
  inputs: { birthYear: 1991 },
  wageOverrides: [],
  growthRate: 0.02,
};

const fullImportState = {
  schemaVersion: 3,
  inputs: { birthYear: 1991 },
  wageOverrides: [],
  growthRate: 0.03,
  fallbackEnabled: true,
};

function stateWith(overrides = {}) {
  return { ...baseState, ...overrides };
}

function stateWithOverrides(wageOverrides, extra = {}) {
  return { inputs: {}, wageOverrides, growthRate: 0.02, ...extra };
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("storage metadata", () => {
  it("exports SCHEMA_VERSION 3", () => {
    expect(SCHEMA_VERSION).toBe(3);
  });

  it("exports the storage key", () => {
    expect(STORAGE_KEY).toBe("pension-state");
  });
});

describe("defaultState", () => {
  it("returns the default state", () => {
    expect(defaultState()).toEqual({
      schemaVersion: 3,
      inputs: {},
      wageOverrides: [],
      growthRate: 0.02,
      fallbackEnabled: true,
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
      fallbackEnabled: false,
    });

    const loaded = loadState();
    expect(loaded.schemaVersion).toBe(3);
    expect(loaded.inputs).toEqual({ birthYear: 1991, coefficient: 1.2 });
    expect(loaded.wageOverrides).toEqual([
      { year: 2026, contributionWage: 13000, remark: "自定义" },
    ]);
    expect(loaded.growthRate).toBe(0.03);
    expect(loaded.fallbackEnabled).toBe(false);
  });

  it("defaults fallbackEnabled to true for old saved states", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        schemaVersion: 3,
        inputs: {},
        wageOverrides: [],
        growthRate: 0.02,
      }),
    );

    expect(loadState().fallbackEnabled).toBe(true);
  });

  it("adds schemaVersion and a valid ISO savedAt when saving", () => {
    saveState(baseState);

    const stored = JSON.parse(localStorage.getItem(KEY));
    expect(stored.schemaVersion).toBe(3);
    expect(typeof stored.savedAt).toBe("string");
    expect(new Date(stored.savedAt).toISOString()).toBe(stored.savedAt);
  });

  it("rejects a state missing required fields", () => {
    expect(() => saveState({ inputs: { birthYear: 1992 } })).toThrow(/无法保存/);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("does not overwrite existing storage when a save is rejected", () => {
    saveState(baseState);
    const before = localStorage.getItem(KEY);

    expect(() => saveState({ inputs: { birthYear: 1992 } })).toThrow(/无法保存/);

    expect(localStorage.getItem(KEY)).toBe(before);
  });

  it("strips unknown top-level fields", () => {
    saveState(stateWith({ forecast: { total: 1 } }));

    expect(loadState()).not.toHaveProperty("forecast");
    expect(JSON.parse(localStorage.getItem(KEY))).not.toHaveProperty("forecast");
  });

  it("preserves unknown keys inside inputs", () => {
    saveState(stateWith({ inputs: { birthYear: 1991, note: "备注", nested: { a: 1 } } }));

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

  it("throws and stores nothing for an invalid state", () => {
    expect(() => saveState(stateWith({ growthRate: 0.5 }))).toThrow(/无法保存/);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it.each([null, [], "state", new Date()])("rejects a non-plain-object state (%s)", (value) => {
    expect(() => saveState(value)).toThrow(/状态必须是对象/);
  });

  it("accepts a null-prototype state object", () => {
    const state = Object.assign(Object.create(null), baseState);

    expect(() => saveState(state)).not.toThrow();
    expect(loadState().inputs).toEqual(baseState.inputs);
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

  it("keeps valid inputs when savedAt is invalid", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ schemaVersion: 3, savedAt: "not-a-date", ...baseState }),
    );

    const loaded = loadState();
    expect(loaded.inputs).toEqual(baseState.inputs);
    expect(loaded.wageOverrides).toEqual([]);
    expect(loaded.growthRate).toBe(0.02);
    expect(loaded).not.toHaveProperty("savedAt");
  });

  it("defaults growthRate when the stored state omits it", () => {
    localStorage.setItem(KEY, JSON.stringify({ schemaVersion: 3, inputs: {}, wageOverrides: [] }));

    expect(loadState().growthRate).toBe(0.02);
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

    expect(JSON.parse(exportState(stateWith({ savedAt }))).savedAt).toBe(savedAt);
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

  it("strips unknown top-level fields when exporting", () => {
    const parsed = JSON.parse(exportState(stateWith({ forecast: { total: 1 } })));

    expect(parsed).not.toHaveProperty("forecast");
    expect(parsed.inputs).toEqual(baseState.inputs);
  });

  it("throws when exporting duplicate override years", () => {
    const state = stateWithOverrides([
      { year: 2026, contributionWage: 10000 },
      { year: 2026, pensionBase: 11000 },
    ]);

    expect(() => exportState(state)).toThrow(/导出失败/);
    expect(() => exportState(state)).toThrow(/不能重复/);
  });

  it("throws when exporting an out-of-range growthRate", () => {
    expect(() => exportState(stateWith({ growthRate: 0.5 }))).toThrow(/导出失败/);
  });

  it.each([null, [], new Date()])("rejects a non-plain-object export (%s)", (value) => {
    expect(() => exportState(value)).toThrow(/状态必须是对象/);
  });

  it("does not write localStorage when importing", () => {
    importState(JSON.stringify(fullImportState));

    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("strips unknown top-level fields when importing", () => {
    const json = JSON.stringify({ ...fullImportState, forecast: { total: 1 } });

    expect(importState(json)).not.toHaveProperty("forecast");
  });

  it("imports a full valid state", () => {
    expect(importState(JSON.stringify(fullImportState))).toEqual(fullImportState);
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

describe("serialization failures", () => {
  it("throws a Chinese error when saving a BigInt value", () => {
    expect(() => saveState(stateWith({ inputs: { big: 10n } }))).toThrow(/无法序列化数据/);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("throws a Chinese error when exporting a circular value", () => {
    const circular = {};
    circular.self = circular;

    expect(() => exportState(stateWith({ inputs: { circular } }))).toThrow(/无法序列化数据/);
  });
});

describe("localStorage failures", () => {
  // happy-dom 首次读取 Storage 方法时会把它绑定为 localStorage 实例的自有方法，
  // 此后修改 Storage.prototype 不再影响实例；因此直接对 localStorage 实例打桩，
  // 这正是被测代码实际调用的对象。
  it("returns the default state when reading throws", () => {
    const getItem = vi.spyOn(localStorage, "getItem").mockImplementationOnce(() => {
      throw new Error("read failed");
    });

    expect(loadState()).toEqual(defaultState());
    expect(getItem).toHaveBeenCalledTimes(1);
  });

  it("throws a Chinese error when writing throws", () => {
    const setItem = vi.spyOn(localStorage, "setItem").mockImplementationOnce(() => {
      throw new Error("write failed");
    });

    expect(() => saveState(baseState)).toThrow(/本地存储不可用/);
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("silently ignores removal failures", () => {
    saveState(baseState);
    const removeItem = vi.spyOn(localStorage, "removeItem").mockImplementationOnce(() => {
      throw new Error("remove failed");
    });

    expect(() => clearState()).not.toThrow();
    expect(removeItem).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(KEY)).not.toBeNull();
  });
});

describe("wage override validation", () => {
  it("rejects duplicate override years", () => {
    const state = stateWithOverrides([
      { year: 2026, contributionWage: 10000 },
      { year: 2026, pensionBase: 11000 },
    ]);

    expect(() => saveState(state)).toThrow(/不能重复/);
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
    expect(() => saveState(stateWithOverrides([override]))).not.toThrow();
    expect(loadState().wageOverrides).toEqual([override]);
  });

  it.each([{ year: 2026 }, { year: 2026, contributionWage: null, pensionBase: null }])(
    "rejects an override with no positive value (%o)",
    (override) => {
      expect(() => saveState(stateWithOverrides([override]))).toThrow(/至少填写一项正数/);
      expect(localStorage.getItem(KEY)).toBeNull();
    },
  );

  it.each([0, -1])("rejects a non-positive contribution wage %s", (contributionWage) => {
    expect(() => saveState(stateWithOverrides([{ year: 2026, contributionWage }]))).toThrow(
      /无法保存/,
    );
  });

  it("rejects a non-integer year", () => {
    expect(() =>
      saveState(stateWithOverrides([{ year: 2026.5, contributionWage: 12000 }])),
    ).toThrow(/无法保存/);
  });

  it("rejects overrides that are not an array", () => {
    expect(() => saveState(stateWithOverrides({}))).toThrow(/无法保存/);
  });
});

describe("growthRate validation", () => {
  it.each([0, 0.2])("accepts the boundary value %s", (growthRate) => {
    expect(() => saveState(stateWith({ growthRate }))).not.toThrow();
    expect(loadState().growthRate).toBe(growthRate);
  });

  it.each([-0.01, 0.2001, Number.NaN, 1])("rejects the out-of-bounds value %s", (growthRate) => {
    expect(() => saveState(stateWith({ growthRate }))).toThrow(/无法保存/);
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

describe("validateWageOverride", () => {
  it("returns the parsed value for a valid override", () => {
    const result = validateWageOverride({
      year: 2026,
      contributionWage: 13000,
      pensionBase: null,
      remark: "假设",
    });

    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.value).toMatchObject({
      year: 2026,
      contributionWage: 13000,
      pensionBase: null,
      remark: "假设",
    });
  });

  it("accepts an override with only one positive wage", () => {
    expect(validateWageOverride({ year: 2026, pensionBase: 12000 }).ok).toBe(true);
  });

  it("returns Chinese errors and a null value for invalid input", () => {
    const result = validateWageOverride({ year: 2026 });

    expect(result.ok).toBe(false);
    expect(result.errors[0]).toContain("至少填写一项");
    expect(result.value).toBeNull();
  });

  it("rejects a non-integer year", () => {
    const result = validateWageOverride({ year: 2026.5, contributionWage: 13000 });

    expect(result.ok).toBe(false);
    expect(result.errors).not.toEqual([]);
    expect(result.value).toBeNull();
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

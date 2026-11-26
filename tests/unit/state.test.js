import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { nextTick } from "vue";
import { createAppState } from "../../src/app/state.js";
import { STORAGE_KEY, saveState } from "../../src/data/storage.js";

const VALID_INPUTS = {
  birthYear: 1991,
  retirementAge: 60,
  lifeExpectancy: 85,
  historicalYears: 10,
  historicalIndex: 0.6,
  accountBalance: 100000,
  historicalContribution: 80000,
  coefficient: 0.6,
};

function readStoredState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw == null ? null : JSON.parse(raw);
}

function fillValid(state, overrides = {}) {
  Object.assign(state.inputs, VALID_INPUTS, overrides);
  state.growthRate.value = 0.02;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("createAppState", () => {
  it("starts from defaults when storage is empty", () => {
    const state = createAppState({ currentYear: 2026 });

    expect(state.inputs).toEqual({
      birthYear: null,
      startContributionYear: null,
      retirementAge: null,
      lifeExpectancy: null,
      historicalYears: null,
      historicalIndex: null,
      accountBalance: null,
      historicalContribution: null,
      coefficient: 0.6,
    });
    expect(state.growthRate.value).toBe(0.02);
    expect(state.wageOverrides.value).toEqual([]);
    expect(state.touched).toEqual({});
    expect(state.validation.value.ok).toBe(false);
    expect(state.currentAge.value).toBeNull();
    expect(state.retirementYear.value).toBeNull();
    expect(state.historicalContributionProvided.value).toBe(false);
    expect(state.dataInfo).toEqual({
      version: "2025.1",
      cutoff: 2025,
      lastVerified: "2026-11-26",
    });
  });

  it("gates field errors on touched", () => {
    const state = createAppState({ currentYear: 2026 });
    fillValid(state);
    state.inputs.birthYear = 2030;

    expect(state.fieldError("birthYear")).toBe("");

    state.markTouched("birthYear");
    expect(state.fieldError("birthYear")).toContain("出生年份不能晚于当前年份");
  });

  it("maps errorsByPath to the first issue for a field", () => {
    const state = createAppState({ currentYear: 2026 });
    fillValid(state, { retirementAge: 35 });

    expect(state.validation.value.ok).toBe(false);
    expect(state.errorsByPath.value.retirementAge).toBe("退休年龄必须大于当前年龄");
    expect(state.errorsByPath.value.lifeExpectancy).toBeUndefined();
  });

  it("returns null derived years for an invalid retirement age", () => {
    const state = createAppState({ currentYear: 2026 });
    fillValid(state, { retirementAge: 35 });

    expect(state.currentAge.value).toBe(35);
    expect(state.retirementYear.value).toBeNull();
    expect(state.futureYears.value).toBeNull();
  });

  it("returns null derived values when the birth year is in the future", () => {
    const state = createAppState({ currentYear: 2026 });
    fillValid(state, { birthYear: 2030 });

    expect(state.currentAge.value).toBeNull();
    expect(state.retirementYear.value).toBeNull();
    expect(state.futureYears.value).toBeNull();
  });

  it("tracks whether a historical contribution was provided", () => {
    const state = createAppState({ currentYear: 2026 });
    state.inputs.historicalContribution = 0;
    expect(state.historicalContributionProvided.value).toBe(true);
  });

  it("autosaves inputs, overrides and the growth rate", async () => {
    const state = createAppState({ currentYear: 2026 });
    fillValid(state);
    state.wageOverrides.value = [{ year: 2026, contributionWage: 13000 }];
    await nextTick();

    const stored = readStoredState();
    expect(stored).not.toBeNull();
    expect(stored.inputs).toMatchObject(VALID_INPUTS);
    expect(stored.wageOverrides).toEqual([{ year: 2026, contributionWage: 13000 }]);
    expect(stored.growthRate).toBe(0.02);
    expect(state.storageError.value).toBe("");
  });

  it("keeps the last valid growth rate when g is cleared or out of range", async () => {
    const state = createAppState({ currentYear: 2026 });
    fillValid(state);
    await nextTick();
    expect(readStoredState().growthRate).toBe(0.02);

    state.growthRate.value = 0.25;
    state.inputs.historicalYears = 11;
    await nextTick();

    expect(state.storageError.value).toBe("");
    expect(readStoredState().growthRate).toBe(0.02);
    expect(readStoredState().inputs.historicalYears).toBe(11);
    expect(state.fieldError("growthRate")).toBe("");

    state.markTouched("growthRate");
    expect(state.fieldError("growthRate")).not.toBe("");

    state.growthRate.value = null;
    await nextTick();

    expect(state.storageError.value).toBe("");
    expect(readStoredState().growthRate).toBe(0.02);
  });

  it("reports real storage failures", async () => {
    const state = createAppState({ currentYear: 2026 });
    fillValid(state);
    await nextTick();

    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });

    state.inputs.accountBalance = 120000;
    await nextTick();

    expect(state.storageError.value).toContain("本地存储不可用");
  });

  it("marks persisted non-null inputs as touched on reload", () => {
    saveState({
      inputs: { ...VALID_INPUTS, retirementAge: 35 },
      wageOverrides: [],
      growthRate: 0.02,
    });

    const state = createAppState({ currentYear: 2026 });

    expect(state.touched.retirementAge).toBe(true);
    expect(state.touched.birthYear).toBe(true);
    expect(state.touched.startContributionYear).toBeUndefined();
    expect(state.validation.value.ok).toBe(false);
    expect(state.fieldError("retirementAge")).toBe("退休年龄必须大于当前年龄");
  });

  it("clears storage on reset and saves again after the next change", async () => {
    const state = createAppState({ currentYear: 2026 });
    fillValid(state);
    await nextTick();
    expect(readStoredState()).not.toBeNull();

    state.reset();
    await nextTick();

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(state.inputs.birthYear).toBeNull();
    expect(state.inputs.coefficient).toBe(0.6);
    expect(state.growthRate.value).toBe(0.02);
    expect(state.wageOverrides.value).toEqual([]);
    expect(state.touched).toEqual({});

    state.inputs.birthYear = 1991;
    await nextTick();

    expect(readStoredState().inputs.birthYear).toBe(1991);
  });

  it("clears inputs but keeps wage overrides", async () => {
    const state = createAppState({ currentYear: 2026 });
    fillValid(state);
    state.wageOverrides.value = [{ year: 2026, contributionWage: 13000 }];
    await nextTick();

    state.clearInputs();
    await nextTick();

    const stored = readStoredState();
    expect(stored.inputs.birthYear).toBeNull();
    expect(stored.inputs.coefficient).toBe(0.6);
    expect(stored.growthRate).toBe(0.02);
    expect(stored.wageOverrides).toEqual([{ year: 2026, contributionWage: 13000 }]);
    expect(state.touched).toEqual({});
  });
});

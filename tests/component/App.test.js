import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import App from "../../src/App.vue";

async function setInput(wrapper, id, value) {
  await wrapper.get(`#${id}`).setValue(String(value));
}

async function fillValidInputs(wrapper) {
  await setInput(wrapper, "birth-year", 1991);
  await setInput(wrapper, "retirement-age", 60);
  await setInput(wrapper, "life-expectancy", 85);
  await setInput(wrapper, "historical-years", 10);
  await setInput(wrapper, "historical-index", 0.6);
  await setInput(wrapper, "account-balance", 100000);
  await setInput(wrapper, "historical-contribution", 80000);
  await setInput(wrapper, "coefficient", 60);
  await setInput(wrapper, "growth-rate", 2);
}

function totalPensionValue(wrapper) {
  return Number(wrapper.get('[data-testid="total-pension"]').attributes("data-value"));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-26T00:00:00Z"));
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

describe("App", () => {
  it("renders the title and the personal inputs", () => {
    const wrapper = mount(App);

    expect(wrapper.get("h1").text()).toBe("北京灵活就业人员养老金测算工具");
    for (const id of [
      "birth-year",
      "retirement-age",
      "life-expectancy",
      "historical-years",
      "historical-index",
      "account-balance",
      "historical-contribution",
      "coefficient",
      "growth-rate",
    ]) {
      expect(wrapper.find(`#${id}`).exists()).toBe(true);
    }
  });

  it("derives age and retirement year and computes a result", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await nextTick();

    expect(wrapper.get('[data-testid="current-age"]').text()).toBe("35");
    expect(wrapper.get('[data-testid="retirement-year"]').text()).toBe("2051");

    expect(wrapper.find('[data-testid="result-summary"]').exists()).toBe(true);
    expect(totalPensionValue(wrapper)).toBeGreaterThan(0);
  });

  it("increases the total pension when the contribution coefficient rises", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await nextTick();

    const before = totalPensionValue(wrapper);
    await setInput(wrapper, "coefficient", 100);
    await nextTick();

    expect(totalPensionValue(wrapper)).toBeGreaterThan(before);
  });

  it("shows a retirement-age error and hides the result when invalid", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await nextTick();

    await setInput(wrapper, "retirement-age", 35);
    await nextTick();

    expect(wrapper.text()).toContain("退休年龄必须大于当前年龄");
    expect(wrapper.find('[data-testid="result-summary"]').exists()).toBe(false);
  });

  it("switches between the data and sources tabs", async () => {
    const wrapper = mount(App);

    await wrapper.get('[data-testid="tab-data"]').trigger("click");
    await nextTick();
    expect(wrapper.text()).toContain("2025.1");
    expect(wrapper.text()).toContain("2025");
    expect(wrapper.text()).toContain("数据表与高级覆盖将在 Task 13 完成");

    await wrapper.get('[data-testid="tab-sources"]').trigger("click");
    await nextTick();
    expect(wrapper.text()).toContain("来源页将在 Task 14 完成");
  });

  it("persists inputs, overrides and growth rate to localStorage", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await nextTick();
    await flushPromises();

    const raw = localStorage.getItem("pension-state");
    expect(raw).not.toBeNull();

    const saved = JSON.parse(raw);
    expect(saved.inputs.birthYear).toBe(1991);
    expect(saved.inputs.coefficient).toBe(0.6);
    expect(saved.wageOverrides).toEqual([]);
    expect(saved.growthRate).toBe(0.02);
  });
});

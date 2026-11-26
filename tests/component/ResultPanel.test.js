import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import ResultPanel from "../../src/components/ResultPanel.vue";
import { calculateScenario } from "../../src/calculator/scenario.js";
import goldenCase from "../fixtures/golden-case.json";

const DATA_INFO = {
  version: "2025.1",
  cutoff: 2025,
  lastVerified: "2026-11-26",
};

const goldenResult = calculateScenario(goldenCase);

/**
 * 挂载结果面板；默认使用黄金结果。
 *
 * @param {object} [overrides] 覆盖 props。
 * @returns {import("@vue/test-utils").VueWrapper} 挂载后的 wrapper。
 */
function mountPanel(overrides = {}) {
  return mount(ResultPanel, {
    props: {
      result: goldenResult,
      historicalContributionProvided: true,
      dataInfo: DATA_INFO,
      ...overrides,
    },
  });
}

describe("ResultPanel", () => {
  it("shows the golden first-month pension with a raw data-value", () => {
    const wrapper = mountPanel();
    const total = wrapper.get('[data-testid="total-pension"]');

    expect(total.text()).toContain("7,748.39");
    expect(total.attributes("data-value")).toBe(String(goldenResult.totalPension));
    expect(wrapper.text()).toContain("测算结果");
  });

  it("renders the core result values", () => {
    const wrapper = mountPanel();

    expect(wrapper.get('[data-testid="basic-pension"]').text()).toContain("5,404.35");
    expect(wrapper.get('[data-testid="personal-account-pension"]').text()).toContain("2,344.04");
    expect(wrapper.get('[data-testid="future-cost"]').text()).toContain("564,553.25");
    expect(wrapper.get('[data-testid="payback-years"]').text()).toContain("6.93");
    expect(wrapper.get('[data-testid="result-retirement-year"]').text()).toContain("2051");
    expect(wrapper.get('[data-testid="result-current-age"]').text()).toContain("35");
  });

  it("warns when the projected contribution years are below the minimum", () => {
    const wrapper = mountPanel({
      result: {
        ...goldenResult,
        eligible: false,
        totalContributionYears: 19,
        minimumYears: 20,
      },
    });

    const alert = wrapper.get('[role="alert"]');
    expect(alert.text()).toContain("按当前测算可能无法按月领取基本养老金");
    expect(alert.text()).toContain("19");
    expect(alert.text()).toContain("20");
  });

  it("shows a neutral note when the contribution years meet the minimum", () => {
    const wrapper = mountPanel();

    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    expect(wrapper.text()).toContain("按当前测算符合最低缴费年限要求");
  });

  it("flags payback as excluding historical cost when no historical contribution is provided", () => {
    const wrapper = mountPanel({ historicalContributionProvided: false });

    expect(wrapper.text()).toContain("未含历史投入");
  });

  it("does not show the historical-cost note when the contribution is provided", () => {
    const wrapper = mountPanel({ historicalContributionProvided: true });

    expect(wrapper.text()).not.toContain("未含历史投入");
  });

  it("lists model caveats including data freshness and known limitations", () => {
    const text = mountPanel().text();

    expect(text).toContain("2025.1");
    expect(text).toContain("2025");
    expect(text).toContain("2026-11-26");
    expect(text).toContain("个人账户不计利息");
    expect(text).toContain("退休年龄只支持整数");
    expect(text).toContain("过渡性养老金");
    expect(text).toContain("静态名义值");
    expect(text).toContain("S01");
    expect(text).toContain("S02");
    expect(text).toContain("S04");
    expect(text).toContain("S05");
  });

  it("shows a neutral hint when no result is available", () => {
    const wrapper = mountPanel({ result: null });

    expect(wrapper.get('[data-testid="result-hint"]').text()).toBe("填写完整参数后自动计算");
    expect(wrapper.find('[data-testid="total-pension"]').exists()).toBe(false);
  });
});

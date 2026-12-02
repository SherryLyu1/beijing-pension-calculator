import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import ResultPanel from "../../src/components/ResultPanel.vue";
import { calculateScenario } from "../../src/calculator/scenario.js";
import goldenCase from "../fixtures/golden-case.json";
import employeeCase from "../fixtures/employee-golden-case.json";

const DATA_INFO = {
  version: "2025.1",
  cutoff: 2025,
  lastVerified: "2026-11-26",
};

const goldenResult = calculateScenario(goldenCase);
const employeeResult = calculateScenario(employeeCase);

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
      calcError: null,
      scheme: "flexible",
      ...overrides,
    },
  });
}

describe("ResultPanel", () => {
  it("shows the golden first-month pension with a raw data-value", () => {
    const wrapper = mountPanel();
    const total = wrapper.get('[data-testid="total-pension"]');

    expect(total.text()).toContain("7,748.39");
    expect(total.text()).toContain("/月");
    expect(total.attributes("data-value")).toBe(String(goldenResult.totalPension));
    expect(wrapper.text()).toContain("测算结果");
  });

  it("shows a pending notice instead of a precise pension", () => {
    const wrapper = mountPanel({
      result: {
        ...goldenResult,
        pending: true,
        missingYears: [2030, 2031],
        totalPension: null,
      },
    });

    expect(wrapper.get('[data-testid="result-pending"]').text()).toContain("待确认");
    expect(wrapper.text()).toContain("2030");
    expect(wrapper.text()).toContain("2031");
    expect(wrapper.find('[data-testid="total-pension"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain("首月养老金合计");
  });

  it("adds expandable explanations to every complex metric", () => {
    const wrapper = mountPanel();
    const rows = wrapper
      .findAll(".calculated-result")
      .filter((row) => row.find(".metric-help").exists());

    expect(rows).toHaveLength(7);

    for (const row of rows) {
      const help = row.get(".metric-help");
      const value = row.get(".calculated-result__value");

      expect(help.element.tagName).toBe("DETAILS");
      expect(value.attributes("aria-describedby")).toBe(help.attributes("id"));
    }
  });

  it("renders the core result values without a doubled currency unit", () => {
    const wrapper = mountPanel();
    const basic = wrapper.get('[data-testid="basic-pension"]').text();

    expect(basic).toContain("5,404.35 元/月");
    expect(basic).not.toContain("¥");
    expect(wrapper.get('[data-testid="personal-account-pension"]').text()).toContain(
      "2,344.04 元/月",
    );
    expect(wrapper.get('[data-testid="future-cost"]').text()).toContain("564,553.25 元");
    expect(wrapper.get('[data-testid="payback-years"]').text()).toContain("6.93");
    expect(wrapper.get('[data-testid="result-retirement-year"]').text()).toContain("2051");
    expect(wrapper.get('[data-testid="result-current-age"]').text()).toContain("35");
    expect(wrapper.get('[data-testid="result-total-years"]').text()).toContain("35.0 年");
    expect(wrapper.get('[data-testid="result-minimum-years"]').text()).toContain("20.0 年");
    expect(wrapper.text()).toContain("退休年份适用最低缴费年限");
  });

  it("uses a persistent polite live region and warns below the minimum years", async () => {
    const wrapper = mountPanel();
    const status = wrapper.get('[role="status"]');

    expect(status.attributes("aria-live")).toBe("polite");
    expect(status.text()).toContain("按当前测算符合最低缴费年限要求");
    expect(status.text()).toContain("35.0 年");
    expect(status.text()).toContain("20.0 年");

    const before = status.element;
    await wrapper.setProps({
      result: { ...goldenResult, eligible: false, totalContributionYears: 19, minimumYears: 20 },
    });

    const after = wrapper.get('[role="status"]');
    expect(after.element).toBe(before);
    expect(after.attributes("aria-live")).toBe("polite");
    expect(after.text()).toContain("按当前测算可能无法按月领取基本养老金");
    expect(after.text()).toContain("19.0 年");
    expect(after.text()).toContain("20.0 年");
    expect(after.classes()).toContain("eligibility-alert--warning");
  });

  it("formats fractional contribution years consistently with the grid", () => {
    const wrapper = mountPanel({
      result: {
        ...goldenResult,
        eligible: false,
        totalContributionYears: 17.95,
        minimumYears: 18,
      },
    });

    const text = wrapper.get('[role="status"]').text();
    expect(text).toContain("17.95 年");
    expect(text).toContain("18.0 年");
    expect(text).not.toContain("18.0 年，低于最低缴费年限 18.0 年");
    expect(wrapper.get('[data-testid="result-total-years"]').text()).toContain("17.95 年");
  });

  it("keeps the live region mounted so its first valid text is announced", async () => {
    const wrapper = mountPanel({
      result: { ...goldenResult, totalContributionYears: null },
    });
    const status = wrapper.get('[role="status"]');

    expect(status.text()).toBe("");

    const before = status.element;
    await wrapper.setProps({ result: goldenResult });

    const after = wrapper.get('[role="status"]');
    expect(after.element).toBe(before);
    expect(after.text()).toContain("35.0 年");
    expect(after.text()).toContain("20.0 年");
  });

  it("shows split personal and employer costs in employee mode", () => {
    const wrapper = mountPanel({ scheme: "employee", result: employeeResult });

    expect(wrapper.get('[data-testid="total-pension"]').text()).toContain("10,182.55");
    expect(wrapper.get('[data-testid="future-cost"]').text()).toContain("376,368.83 元");
    expect(wrapper.get('[data-testid="future-employer-cost"]').text()).toContain("752,737.67 元");
    expect(wrapper.get('[data-testid="future-total-cost"]').text()).toContain("1,129,106.50 元");
    expect(wrapper.get('[data-testid="total-investment"]').text()).toContain("456,368.83 元");
    expect(wrapper.text()).toContain("个人累计投入");
    expect(wrapper.get('[data-testid="model-caveats"]').text()).toContain("单位缴费");
  });

  it("flags payback and total investment as excluding historical cost", () => {
    const wrapper = mountPanel({ historicalContributionProvided: false });
    const note = wrapper.get('[data-testid="historical-cost-note"]').text();

    expect(note).toContain("未含历史投入");
    expect(note).toContain("回本年限");
    expect(note).toContain("累计投入");
    expect(wrapper.text()).toContain("累计投入（仅未来成本）");
  });

  it("uses the plain total-investment label when historical cost is provided", () => {
    const wrapper = mountPanel({ historicalContributionProvided: true });

    expect(wrapper.find('[data-testid="historical-cost-note"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain("（仅未来成本）");
  });

  it("renders a dash for payout months when payout years are missing", () => {
    const wrapper = mountPanel({ result: { ...goldenResult, payoutYears: null } });

    expect(wrapper.get('[data-testid="payout-months"]').text()).toBe("—");
  });

  it("lists model caveats including the account accrual basis and correct sources", () => {
    const wrapper = mountPanel();
    const text = wrapper.text();

    expect(text).toContain("2025.1");
    expect(text).toContain("2025 年");
    expect(text).toContain("2026-11-26");
    expect(text).toContain("8%");
    expect(text).toContain("缴费基数");
    expect(text).toContain("随 K");
    expect(text).toContain("不计个人账户利息");
    expect(text).toContain("退休年龄只支持整数");
    expect(text).toContain("过渡性养老金");
    expect(text).toContain("静态名义值");
    expect(text).toContain("政策可能调整，以官方发布为准");
    expect(text).toContain("政策来源见");
    expect(text).toContain("「来源与说明」页");
    expect(text).toContain("S01–S09");
    expect(text).toContain("S01");
    expect(text).toContain("S03");
    expect(text).toContain("S04");
    expect(text).toContain("S05");
    expect(text).toContain("S09");

    const transitionalLine = wrapper
      .get('[data-testid="model-caveats"]')
      .findAll("li")
      .map((item) => item.text())
      .find((line) => line.includes("过渡性养老金"));
    expect(transitionalLine).toBeDefined();
    expect(transitionalLine).toContain("S01");
    expect(transitionalLine).not.toContain("S02");
  });

  it("renders placeholder caveats without crashing when dataInfo is null", () => {
    const wrapper = mountPanel({ dataInfo: null });
    const text = wrapper.text();

    expect(text).toContain("数据版本 —");
    expect(text).toContain("数据截止 —");
    expect(text).toContain("最后核验 —");
  });

  it("shows a neutral hint when no result is available", () => {
    const wrapper = mountPanel({ result: null });

    expect(wrapper.get('[data-testid="result-hint"]').text()).toBe("填写完整参数后自动计算");
    expect(wrapper.find('[data-testid="total-pension"]').exists()).toBe(false);
  });

  it("suppresses the hint when a calculation error is present", () => {
    const wrapper = mountPanel({ result: null, calcError: "测算失败" });

    expect(wrapper.find('[data-testid="result-hint"]').exists()).toBe(false);
  });
});

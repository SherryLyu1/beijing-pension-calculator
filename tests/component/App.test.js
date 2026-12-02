import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { nextTick } from "vue";
import App from "../../src/App.vue";
import { STORAGE_KEY } from "../../src/data/storage.js";
import { MODEL_CONFIG } from "../../src/config/modelConfig.js";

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

function seedState(inputs) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ schemaVersion: 3, inputs, wageOverrides: [], growthRate: 0.02 }),
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-26T00:00:00Z"));
  vi.restoreAllMocks();
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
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
    expect(wrapper.find('[data-testid="validation-banner"]').exists()).toBe(false);
  });

  it("shows the hero value proposition and focuses the first input from CTA", async () => {
    const wrapper = mount(App, { attachTo: document.body });
    const hero = wrapper.get('[data-testid="hero"]');

    expect(hero.text()).toContain("你退休后");
    expect(hero.text()).toContain("每月能领多少");
    expect(hero.text()).toContain("北京官方数据");
    expect(hero.text()).toContain("本地计算，不上传");
    expect(hero.find("svg").exists()).toBe(true);

    await wrapper.get('[data-testid="hero-cta"]').trigger("click");
    expect(document.activeElement?.id).toBe("birth-year");
    wrapper.unmount();
  });

  it("shows query guidance for retirement age and account balance", () => {
    const wrapper = mount(App);
    const retirementHelp = wrapper.get('[data-testid="retirement-age-help"]');
    const accountHelp = wrapper.get('[data-testid="account-balance-help"]');

    expect(retirementHelp.text()).toContain("怎么查");
    expect(retirementHelp.text()).toContain("12333");
    expect(accountHelp.text()).toContain("个人账户储存额");
    expect(accountHelp.text()).toContain("不是银行卡余额");

    const links = accountHelp.findAll("a");
    expect(links.some((link) => link.attributes("href").includes("si.12333.gov.cn"))).toBe(true);
    expect(links.some((link) => link.attributes("href").includes("rsj.beijing.gov.cn"))).toBe(true);

    for (const help of [retirementHelp, accountHelp]) {
      expect(help.text()).toContain("微信");
      expect(help.text()).toContain("支付宝");
      expect(help.text()).toContain("第三方入口，数据以官方为准");
      expect(help.text()).toContain("最后核对");
    }
  });

  it("renders configured help for every visible input", () => {
    const wrapper = mount(App);
    const visibleFields = [
      "birth-year",
      "start-contribution-year",
      "retirement-age",
      "life-expectancy",
      "historical-years",
      "historical-index",
      "account-balance",
      "historical-contribution",
      "coefficient",
      "growth-rate",
    ];

    for (const id of visibleFields) {
      expect(wrapper.get(`#${id}-help`).element.tagName, id).toBe("DETAILS");
      expect(wrapper.get(`#${id}`).attributes("aria-describedby"), id).toContain(`${id}-help`);
    }

    expect(wrapper.find("#current-monthly-wage-help").exists()).toBe(false);
    expect(wrapper.find("#wage-growth-rate-help").exists()).toBe(false);
  });

  it("shows employee-specific help only in employee mode", async () => {
    const wrapper = mount(App);
    await wrapper.get('[data-testid="scheme-employee"]').setValue(true);
    await nextTick();

    for (const id of ["current-monthly-wage", "wage-growth-rate"]) {
      expect(wrapper.get(`#${id}-help`).element.tagName, id).toBe("DETAILS");
      expect(wrapper.get(`#${id}`).attributes("aria-describedby"), id).toBe(`${id}-help`);
    }
    expect(wrapper.find("#coefficient-help").exists()).toBe(false);
    expect(wrapper.find("#coefficient").exists()).toBe(false);
  });

  it("introduces sections A, B and C", () => {
    const wrapper = mount(App);
    const intros = wrapper.findAll(".section-intro").map((intro) => intro.text());

    expect(intros).toHaveLength(3);
    expect(intros[0]).toContain("出生年份");
    expect(intros[1]).toContain("个人权益记录单");
    expect(intros[2]).toContain("增长率");
  });

  it("shows a three-step getting started card with official entry links", () => {
    const wrapper = mount(App);
    const card = wrapper.get('[data-testid="getting-started"]');

    expect(card.text()).toContain("不知道填什么");
    expect(card.text()).toContain("查个人权益记录单");
    expect(card.text()).toContain("填历史年限");
    expect(card.text()).toContain("选未来缴费策略");

    const hrefs = card.findAll("a").map((link) => link.attributes("href"));
    expect(hrefs).toContain("https://si.12333.gov.cn");
    expect(hrefs).toContain("https://rsj.beijing.gov.cn");
  });

  it("places getting started immediately before section B", () => {
    const wrapper = mount(App);
    const intro = wrapper.get('[data-testid="getting-started"]').element;
    const sections = wrapper.findAll("section.card");
    const sectionA = sections.find((section) => section.text().includes("A 基本信息")).element;
    const sectionB = sections.find((section) => section.text().includes("B 历史参保")).element;

    expect(sectionA.compareDocumentPosition(intro) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(intro.nextElementSibling).toBe(sectionB);
  });

  it("explains what life expectancy affects", () => {
    const wrapper = mount(App);
    const help = wrapper.get("#life-expectancy-help").text();

    expect(help).toContain("70–90");
    expect(help).toContain("不改变每月养老金");
    expect(help).toContain("回本年限");
  });

  it("does not show an editable tag", () => {
    const wrapper = mount(App);

    expect(wrapper.text()).not.toContain("可编辑");
    expect(wrapper.text()).toContain("可选");
  });

  it("marks optional inputs with a distinct style hook", () => {
    const wrapper = mount(App);

    for (const id of ["start-contribution-year", "historical-contribution"]) {
      const field = wrapper.get(`#${id}`).element.closest(".input-field");
      expect(field.classList.contains("input-field--optional"), id).toBe(true);
    }
    const requiredField = wrapper.get("#birth-year").element.closest(".input-field");
    expect(requiredField.classList.contains("input-field--optional")).toBe(false);
  });

  it("shows an expandable glossary with eight terms", () => {
    const wrapper = mount(App);
    const glossary = wrapper.get('[data-testid="glossary"]');

    expect(glossary.element.tagName).toBe("DETAILS");
    expect(glossary.findAll("dt")).toHaveLength(8);
    expect(glossary.text()).toContain("缴费基数");
    expect(glossary.text()).toContain("回本年限");
  });

  it("switches to employee inputs and hides K", async () => {
    const wrapper = mount(App);
    await wrapper.get('[data-testid="scheme-employee"]').setValue(true);
    await nextTick();

    expect(wrapper.find("#current-monthly-wage").exists()).toBe(true);
    expect(wrapper.find("#wage-growth-rate").exists()).toBe(true);
    expect(wrapper.find("#coefficient").exists()).toBe(false);
    expect(wrapper.text()).toContain("个人 8% + 单位 16%");
  });

  it("explains that historical contribution only affects cost and payback", () => {
    const wrapper = mount(App);

    expect(wrapper.text()).toContain("只用于累计投入和回本年限，不影响养老金金额");
  });

  it("persists the approximation fallback switch", async () => {
    const wrapper = mount(App);
    await wrapper.get('[data-testid="tab-data"]').trigger("click");
    const toggle = wrapper.get('[data-testid="fallback-toggle"] input');

    expect(toggle.element.checked).toBe(true);

    await toggle.setValue(false);
    await nextTick();

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)).fallbackEnabled).toBe(false);
  });

  it("derives age and retirement year and computes a result", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await nextTick();

    expect(wrapper.get('[data-testid="current-age"]').text()).toBe("35");
    expect(wrapper.get('[data-testid="retirement-year"]').text()).toBe("2051");

    expect(wrapper.find('[data-testid="result-summary"]').exists()).toBe(true);
    expect(totalPensionValue(wrapper)).toBeGreaterThan(0);
    expect(wrapper.find('[data-testid="annual-detail"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid^="annual-row-"]')).toHaveLength(25);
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
    expect(wrapper.get("#retirement-age").attributes("aria-invalid")).toBe("true");
    expect(wrapper.get('[data-testid="retirement-year"]').text()).toBe("—");
  });

  it("switches between the data and sources tabs", async () => {
    const wrapper = mount(App);
    expect(wrapper.get("#panel-data").attributes("style")).toContain("display: none");

    await wrapper.get('[data-testid="tab-data"]').trigger("click");
    await nextTick();
    expect(wrapper.get("#panel-data").attributes("style") ?? "").not.toContain("display: none");
    expect(wrapper.get("#panel-calc").attributes("style")).toContain("display: none");
    expect(wrapper.text()).toContain("2026.1");
    expect(wrapper.text()).toContain("2025");
    expect(wrapper.find('[data-testid="wage-data-table"]').exists()).toBe(true);
    expect(wrapper.text()).toContain("高级：覆盖某一年数据（用于假设分析）");

    await wrapper.get('[data-testid="tab-sources"]').trigger("click");
    await nextTick();
    expect(wrapper.get("#panel-sources").attributes("style") ?? "").not.toContain("display: none");
    expect(wrapper.find('[data-testid="sources-page"]').exists()).toBe(true);
    expect(wrapper.findAll('[data-testid^="source-S"]')).toHaveLength(9);
  });

  it("opens the sources tab from the footer entry", async () => {
    const wrapper = mount(App);
    const link = wrapper.get(".app-footer a[data-source-link]");

    await link.trigger("click");
    await nextTick();
    await nextTick();

    expect(wrapper.get('[data-testid="tab-sources"]').attributes("aria-selected")).toBe("true");
    expect(wrapper.get("#panel-sources").attributes("style") ?? "").not.toContain("display: none");
  });

  it("opens the sources tab when a citation is clicked", async () => {
    const wrapper = mount(App);
    const citation = wrapper.get('[data-testid="fixed-parameters"] a[data-source-link]');

    await citation.trigger("click");
    await nextTick();
    await nextTick();

    expect(wrapper.get('[data-testid="tab-sources"]').attributes("aria-selected")).toBe("true");
    expect(wrapper.get("#panel-sources").attributes("style") ?? "").not.toContain("display: none");
    expect(wrapper.find('[data-testid="source-S01"]').exists()).toBe(true);
  });

  it("shows a read-only wage table with no built-in edit or delete buttons", async () => {
    const wrapper = mount(App);

    await wrapper.get('[data-testid="tab-data"]').trigger("click");
    await nextTick();

    const table = wrapper.get('[data-testid="wage-data-table"]');
    expect(table.text()).toContain("11,937");
    expect(table.text()).toContain("12,049");
    expect(table.text()).toContain("内置官方");
    expect(table.findAll("button")).toHaveLength(0);
    expect(wrapper.text()).toContain("高级：覆盖某一年数据（用于假设分析）");
  });

  it("moves between tabs with arrow keys and roving tabindex", async () => {
    const wrapper = mount(App);
    const calcTab = wrapper.get('[data-testid="tab-calc"]');

    expect(calcTab.attributes("tabindex")).toBe("0");
    expect(wrapper.get('[data-testid="tab-data"]').attributes("tabindex")).toBe("-1");

    await calcTab.trigger("keydown", { key: "ArrowRight" });
    await nextTick();

    expect(wrapper.get('[data-testid="tab-data"]').attributes("aria-selected")).toBe("true");
    expect(wrapper.get('[data-testid="tab-data"]').attributes("tabindex")).toBe("0");
    expect(calcTab.attributes("tabindex")).toBe("-1");
    expect(wrapper.get("#panel-data").attributes("style") ?? "").not.toContain("display: none");

    await wrapper.get('[data-testid="tab-data"]').trigger("keydown", { key: "ArrowRight" });
    await nextTick();

    expect(wrapper.get('[data-testid="tab-sources"]').attributes("aria-selected")).toBe("true");
  });

  it("derives the fixed parameters from the model config", () => {
    const wrapper = mount(App);
    const cards = wrapper.findAll(".fixed-parameter");

    expect(cards).toHaveLength(4);
    expect(cards[0].text()).toContain(
      `${Math.round(MODEL_CONFIG.flexibleEmploymentContributionRate * 100)}%`,
    );
    expect(cards[1].text()).toContain(
      `${Math.round(MODEL_CONFIG.personalAccountAllocationRate * 100)}%`,
    );
    expect(cards[2].text()).toContain(`${Math.round(MODEL_CONFIG.basicPensionRate * 100)}%`);
    expect(cards[3].text()).toContain("模型简化");
    expect(cards[3].text()).not.toContain("依据 S01");
  });

  it("does not show banner errors for untouched empty fields", async () => {
    const wrapper = mount(App);

    await setInput(wrapper, "birth-year", 1991);
    await nextTick();

    expect(wrapper.find('[data-testid="validation-banner"]').exists()).toBe(false);

    await setInput(wrapper, "life-expectancy", 85);
    await setInput(wrapper, "retirement-age", 35);
    await nextTick();

    const banner = wrapper.get('[data-testid="validation-banner"]');
    expect(banner.text()).toContain("退休年龄：退休年龄必须大于当前年龄");
    expect(banner.text()).not.toContain("历史缴费年限");
  });

  it("shows only one banner issue per field", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await nextTick();

    await setInput(wrapper, "retirement-age", 35);
    await nextTick();

    const retirementIssues = wrapper
      .findAll('[data-testid="validation-banner"] li')
      .filter((item) => item.text().includes("退休年龄"));

    expect(retirementIssues).toHaveLength(1);
    expect(retirementIssues[0].text()).toContain("退休年龄必须大于当前年龄");
  });

  it("shows a non-blocking start-year consistency warning", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await setInput(wrapper, "start-contribution-year", 2020);
    await nextTick();

    const warning = wrapper.get('[data-testid="validation-warnings"]');
    expect(warning.text()).toContain("超过开始缴费年份至今");
    expect(wrapper.find('[data-testid="validation-banner"]').exists()).toBe(false);
    expect(wrapper.find('[data-testid="result-summary"]').exists()).toBe(true);
  });

  it("rejects a start contribution year later than the current year", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await setInput(wrapper, "start-contribution-year", 2027);
    await nextTick();

    expect(wrapper.get("#start-contribution-year").attributes("aria-invalid")).toBe("true");
    expect(wrapper.text()).toContain("开始缴费年份不能晚于当前年份");
    expect(wrapper.find('[data-testid="result-summary"]').exists()).toBe(false);
  });

  it("shows persisted invalid inputs as touched after reload", async () => {
    seedState({ ...VALID_INPUTS, retirementAge: 35 });

    const wrapper = mount(App);
    await nextTick();

    expect(wrapper.find('[data-testid="validation-banner"]').exists()).toBe(true);
    expect(wrapper.get("#retirement-age").attributes("aria-invalid")).toBe("true");
    expect(wrapper.find('[data-testid="result-summary"]').exists()).toBe(false);
  });

  it("shows a storage banner when saving fails", async () => {
    const wrapper = mount(App);
    await setInput(wrapper, "birth-year", 1991);
    await nextTick();

    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new Error("boom");
    });

    await setInput(wrapper, "retirement-age", 60);
    await nextTick();

    expect(wrapper.find('[data-testid="storage-error"]').exists()).toBe(true);
  });

  it("resets to defaults and clears storage until the next edit", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await nextTick();
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    await wrapper.get('[data-testid="reset-button"]').trigger("click");
    await nextTick();
    await nextTick();

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(wrapper.get("#birth-year").element.value).toBe("");
    expect(wrapper.get("#coefficient").element.value).toBe("60");

    await setInput(wrapper, "birth-year", 1991);
    await nextTick();
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    await wrapper.get('[data-testid="clear-button"]').trigger("click");
    await nextTick();

    expect(wrapper.get("#birth-year").element.value).toBe("");
    expect(wrapper.get("#growth-rate").element.value).toBe("2");
  });

  it("persists inputs, overrides and growth rate to localStorage", async () => {
    const wrapper = mount(App);
    await fillValidInputs(wrapper);
    await nextTick();
    await flushPromises();

    const raw = localStorage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();

    const saved = JSON.parse(raw);
    expect(saved.inputs.birthYear).toBe(1991);
    expect(saved.inputs.coefficient).toBe(0.6);
    expect(saved.wageOverrides).toEqual([]);
    expect(saved.growthRate).toBe(0.02);
  });
});

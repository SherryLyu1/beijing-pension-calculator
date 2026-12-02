import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import AnnualDetailTable from "../../src/components/AnnualDetailTable.vue";
import { calculateScenario } from "../../src/calculator/scenario.js";
import goldenCase from "../fixtures/golden-case.json";
import employeeCase from "../fixtures/employee-golden-case.json";

const goldenResult = calculateScenario(goldenCase);
const employeeResult = calculateScenario(employeeCase);
const k100Result = calculateScenario({ ...goldenCase, coefficient: 1 });

function mountTable(props = {}) {
  return mount(AnnualDetailTable, {
    props: {
      rows: goldenResult.annualRows,
      coefficient: goldenCase.coefficient,
      scheme: "flexible",
      ...props,
    },
  });
}

describe("AnnualDetailTable", () => {
  it("renders one table row per future year and a two-card mobile preview", () => {
    const wrapper = mountTable();

    expect(wrapper.findAll("tbody tr")).toHaveLength(25);
    expect(wrapper.findAll(".annual-card")).toHaveLength(2);
    expect(wrapper.get('[data-testid="annual-row-2027"]').text()).toContain("2027");
    expect(wrapper.get('[data-testid="annual-row-2051"]').text()).toContain("2051");
    expect(wrapper.get('[data-testid="annual-card-2027"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="annual-card-2029"]').exists()).toBe(false);
  });

  it("shows a two-year preview and toggles the remaining years", async () => {
    const wrapper = mountTable();
    const toggle = wrapper.get('[data-testid="annual-detail-toggle"]');

    expect(wrapper.findAll(".annual-card")).toHaveLength(2);
    expect(toggle.text()).toContain("23 年");
    expect(toggle.attributes("aria-expanded")).toBe("false");

    await toggle.trigger("click");

    expect(wrapper.findAll(".annual-card")).toHaveLength(25);
    expect(wrapper.get('[data-testid="annual-card-2029"]').exists()).toBe(true);
    expect(toggle.text()).toContain("收起");
    expect(toggle.attributes("aria-expanded")).toBe("true");
  });

  it("shows a pending notice instead of annual rows", () => {
    const wrapper = mountTable({ rows: [], pending: true, missingYears: [2030, 2031] });

    const notice = wrapper.get('[data-testid="annual-detail-pending"]');
    expect(notice.text()).toContain("待确认");
    expect(notice.text()).toContain("2030");
    expect(notice.text()).toContain("2031");
    expect(wrapper.find("table").exists()).toBe(false);
  });

  it("uses the contribution series for cost and account values", () => {
    const wrapper = mountTable();
    const row = wrapper.get('[data-testid="annual-row-2027"]');

    expect(row.text()).toContain("12,240.00");
    expect(row.text()).toContain("7,344.00");
    expect(row.text()).toContain("17,625.60");
    expect(row.text()).toContain("7,050.24");
    expect(row.text()).toContain("60.0%");
    expect(row.text()).toContain("系统预测");
    expect(row.text()).toContain("按增长率 g 预测");
  });

  it("changes contribution base, cost and account growth when K changes", () => {
    const wrapper = mountTable({ rows: k100Result.annualRows, coefficient: 1 });
    const row = wrapper.get('[data-testid="annual-row-2027"]');

    expect(row.text()).toContain("100.0%");
    expect(row.text()).toContain("12,240.00");
    expect(row.text()).toContain("29,376.00");
    expect(row.text()).toContain("11,750.40");
  });

  it("accumulates cost and account growth across rows", () => {
    const wrapper = mountTable({ rows: k100Result.annualRows, coefficient: 1 });
    const rows = wrapper.findAll("tbody tr");
    const numberAt = (row, index) => Number(row.findAll("td")[index].text().replace(/,/g, ""));

    const firstCost = numberAt(rows[0], 6);
    const secondCost = numberAt(rows[1], 6);
    const firstCumulativeCost = numberAt(rows[0], 9);
    const secondCumulativeCost = numberAt(rows[1], 9);
    const firstCumulativeAccount = numberAt(rows[0], 10);
    const secondCumulativeAccount = numberAt(rows[1], 10);

    expect(firstCumulativeCost).toBe(firstCost);
    expect(secondCumulativeCost).toBeCloseTo(firstCost + secondCost, 2);
    expect(secondCumulativeCost).toBeGreaterThan(firstCumulativeCost);
    expect(secondCumulativeAccount).toBeGreaterThan(firstCumulativeAccount);
  });

  it("shows employee personal and employer costs per year", () => {
    const wrapper = mountTable({
      rows: employeeResult.annualRows,
      coefficient: null,
      scheme: "employee",
    });
    const row = wrapper.get('[data-testid="annual-row-2027"]');

    expect(row.text()).toContain("100.00%");
    expect(row.text()).toContain("11,750.40");
    expect(row.text()).toContain("23,500.80");
    expect(wrapper.get('[data-testid="annual-card-2027"]').text()).toContain("23,500.80");
  });

  it("shows user override text instead of a built-in source", () => {
    const wrapper = mountTable({
      rows: [
        {
          ...goldenResult.annualRows[0],
          sourceType: "override",
          remark: "假设分析",
        },
      ],
    });

    expect(wrapper.get('[data-testid="annual-row-2027"]').text()).toContain("用户覆盖：假设分析");
  });

  it("renders nothing when there are no annual rows", () => {
    const wrapper = mountTable({ rows: [] });

    expect(wrapper.find('[data-testid="annual-detail"]').exists()).toBe(false);
  });
});

import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import DataAssumptionsPage from "../../src/components/DataAssumptionsPage.vue";
import DataSourceBadge from "../../src/components/DataSourceBadge.vue";
import { getPolicySource } from "../../src/config/policySources.js";
import { WAGE_DATA } from "../../src/data/wageData.js";

const BASE_PROPS = {
  dataInfo: {
    version: "2025.1",
    cutoff: 2025,
    lastVerified: "2026-11-26",
  },
  wageData: WAGE_DATA,
  overrides: [],
  currentYear: 2026,
  error: "",
};

const OVERRIDE_2026 = {
  year: 2026,
  contributionWage: 13000,
  pensionBase: 12010,
  remark: "假设工资增长更快",
  updatedAt: "2026-11-26T00:00:00.000Z",
};

function mountPage(props = {}) {
  return mount(DataAssumptionsPage, {
    props: { ...BASE_PROPS, ...props },
  });
}

describe("DataAssumptionsPage", () => {
  it("renders the data version, cutoff year and last verified date", () => {
    const wrapper = mountPage();

    expect(wrapper.get('[data-testid="data-version"]').text()).toBe("2025.1");
    expect(wrapper.get('[data-testid="data-cutoff"]').text()).toContain("2025");
    expect(wrapper.get('[data-testid="data-last-verified"]').text()).toBe("2026-11-26");
  });

  it("shows a scroll hint for the wide wage table", () => {
    const wrapper = mountPage();

    expect(wrapper.get(".table-scroll-hint").text()).toContain("左右滑动");
  });

  it("explains the four data source states", () => {
    const wrapper = mountPage();
    const legend = wrapper.get('[data-testid="source-legend"]');

    for (const text of ["内置官方", "用户覆盖", "系统预测", "近似回退"]) {
      expect(legend.text()).toContain(text);
    }
    expect(legend.text()).toContain("官方通告");
    expect(legend.text()).toContain("按增长率 g 推算");
  });

  it("toggles approximation fallback", async () => {
    const wrapper = mountPage({ fallbackEnabled: false });
    const toggle = wrapper.get('[data-testid="fallback-toggle"] input');

    expect(toggle.element.checked).toBe(false);

    await toggle.setValue(true);

    expect(wrapper.emitted("update:fallback-enabled")).toEqual([[true]]);
  });

  it("renders the built-in row with values, link and builtin badge without buttons", () => {
    const wrapper = mountPage();
    const table = wrapper.get('[data-testid="wage-data-table"]');
    const row = wrapper.get('[data-testid="wage-data-row-2025"]');

    expect(row.text()).toContain("11,937");
    expect(row.text()).toContain("12,049");
    expect(row.text()).toContain("内置官方");
    expect(row.text()).toContain("历史参考");
    expect(row.text()).toContain("2026-11-26");

    const link = row.get("a");
    expect(link.text()).toBe("历史来源");
    expect(link.attributes("href")).toBe(WAGE_DATA[0].sourceUrl);
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toBe("noopener noreferrer");

    expect(table.findAll("button")).toHaveLength(0);
  });

  it("links 2026 contribution and pension sources separately", () => {
    const wrapper = mountPage();
    const row = wrapper.get('[data-testid="wage-data-row-2026"]');
    const links = row.findAll("a");

    expect(links.map((link) => link.text())).toContain("缴费来源");
    expect(links.map((link) => link.text())).toContain("待遇来源");
    expect(links.map((link) => link.attributes("href"))).toContain(
      getPolicySource("S05", 2026).url,
    );
    expect(links.map((link) => link.attributes("href"))).toContain(
      getPolicySource("S04", 2026).url,
    );
  });

  it("shows an override row without removing the built-in row", () => {
    const wrapper = mountPage({ overrides: [OVERRIDE_2026] });
    const rows = wrapper.findAll('[data-testid^="wage-data-row-"]');

    expect(rows).toHaveLength(2);
    expect(wrapper.find('[data-testid="wage-data-row-2025"]').exists()).toBe(true);

    const overrideRow = wrapper.get('[data-testid="wage-data-row-2026"]');
    expect(overrideRow.text()).toContain("13,000");
    expect(overrideRow.text()).toContain("12,010");
    expect(overrideRow.text()).toContain("用户覆盖");
    expect(overrideRow.get(".data-source-badge").text()).toBe("用户覆盖");
    expect(overrideRow.text()).toContain("假设工资增长更快");
  });

  it("marks each wage series separately for a one-sided override", () => {
    const wrapper = mountPage({
      overrides: [
        {
          year: 2025,
          contributionWage: 13000,
          remark: "只改缴费口径",
          updatedAt: "2026-11-26T00:00:00.000Z",
        },
      ],
    });
    const row = wrapper.get('[data-testid="wage-data-row-2025"]');
    const badges = row.findAll(".data-source-badge");

    expect(badges.map((badge) => badge.text())).toEqual(["用户覆盖", "内置官方"]);
    expect(row.text()).toContain("其余口径为内置数据");
    expect(row.get("a").attributes("href")).toBe(WAGE_DATA[0].sourceUrl);
  });

  it("does not label a missing series as built-in for an override-only year", () => {
    const wrapper = mountPage({
      overrides: [{ year: 2027, contributionWage: 13000, updatedAt: "2026-11-26T00:00:00.000Z" }],
    });
    const row = wrapper.get('[data-testid="wage-data-row-2027"]');

    expect(row.findAll(".data-source-badge").map((badge) => badge.text())).toEqual(["用户覆盖"]);
    expect(row.text()).not.toContain("内置官方");
    expect(row.find("a").exists()).toBe(false);
  });

  it("warns when the built-in data is at least two years stale", async () => {
    const wrapper = mountPage({ currentYear: 2026 });

    expect(wrapper.find('[data-testid="data-stale-warning"]').exists()).toBe(false);

    await wrapper.setProps({ currentYear: 2027 });
    const warning = wrapper.get('[data-testid="data-stale-warning"]');
    expect(warning.text()).toBe("内置数据可能过期，请检查新版本");
  });

  it("emits remove-override with the year from the override list", async () => {
    const wrapper = mountPage({ overrides: [OVERRIDE_2026] });

    await wrapper.get('[data-testid="remove-override-2026"]').trigger("click");

    expect(wrapper.emitted("remove-override")).toEqual([[2026]]);
  });

  it("shows the parent error in the override editor", () => {
    const wrapper = mountPage({ error: "该年份已有覆盖，请先删除" });

    expect(wrapper.get('[data-testid="override-error"]').text()).toBe("该年份已有覆盖，请先删除");
  });
});

describe("OverrideEditor", () => {
  it("is collapsed by default with the advanced summary", () => {
    const wrapper = mountPage();
    const details = wrapper.get('[data-testid="override-editor"]');

    expect(details.element.open).toBe(false);
    expect(details.get("summary").text()).toBe("高级：覆盖某一年数据（用于假设分析）");
  });

  it("keeps save disabled until the confirmation checkbox is checked", async () => {
    const wrapper = mountPage();
    const save = wrapper.get('[data-testid="override-save"]');

    expect(save.attributes("disabled")).toBeDefined();

    await wrapper.get("#override-confirm").setValue(true);
    expect(save.attributes("disabled")).toBeUndefined();
  });

  it("emits add-override with nulls for blank fields and resets the form", async () => {
    const wrapper = mountPage();

    await wrapper.get("#override-year").setValue("2026");
    await wrapper.get("#override-contribution-wage").setValue("13000");
    await wrapper.get("#override-remark").setValue("假设分析");
    await wrapper.get("#override-confirm").setValue(true);
    await wrapper.get("form").trigger("submit");

    expect(wrapper.emitted("add-override")).toEqual([
      [{ year: 2026, contributionWage: 13000, pensionBase: null, remark: "假设分析" }],
    ]);
    expect(wrapper.get("#override-year").element.value).toBe("");
    expect(wrapper.get("#override-contribution-wage").element.value).toBe("");
    expect(wrapper.get("#override-confirm").element.checked).toBe(false);
  });

  it("does not submit from Enter before the confirmation is checked", async () => {
    const wrapper = mountPage();

    await wrapper.get("#override-year").setValue("2026");
    await wrapper.get("#override-contribution-wage").setValue("13000");
    await wrapper.get("form").trigger("submit");

    expect(wrapper.emitted("add-override")).toBeUndefined();
    expect(wrapper.get('[data-testid="override-error"]').text()).toContain("请先勾选确认");
    expect(wrapper.get("#override-year").attributes("aria-describedby")).toBe("override-error");
  });

  it("requires at least one wage value", async () => {
    const wrapper = mountPage();

    await wrapper.get("#override-year").setValue("2026");
    await wrapper.get("#override-confirm").setValue(true);
    await wrapper.get("form").trigger("submit");

    expect(wrapper.emitted("add-override")).toBeUndefined();
    expect(wrapper.get('[data-testid="override-error"]').text()).toContain("至少填写一项");
  });

  it("rejects a duplicate year", async () => {
    const wrapper = mountPage({ overrides: [OVERRIDE_2026] });

    await wrapper.get("#override-year").setValue("2026");
    await wrapper.get("#override-contribution-wage").setValue("14000");
    await wrapper.get("#override-confirm").setValue(true);
    await wrapper.get("form").trigger("submit");

    expect(wrapper.emitted("add-override")).toBeUndefined();
    expect(wrapper.get('[data-testid="override-error"]').text()).toContain("该年份已有覆盖");
  });

  it("rejects an out-of-range or non-integer year and marks it invalid", async () => {
    const wrapper = mountPage();

    await wrapper.get("#override-year").setValue("1999");
    await wrapper.get("#override-contribution-wage").setValue("13000");
    await wrapper.get("#override-confirm").setValue(true);
    await wrapper.get("form").trigger("submit");

    expect(wrapper.emitted("add-override")).toBeUndefined();
    expect(wrapper.get("#override-year").attributes("aria-invalid")).toBe("true");
    expect(wrapper.get('[data-testid="override-error"]').text()).toContain("2000–2200");
  });

  it("shows a dash without a unit for a missing series", () => {
    const wrapper = mountPage({
      overrides: [{ year: 2026, contributionWage: 13000, updatedAt: "2026-11-26T00:00:00.000Z" }],
    });
    const item = wrapper.get('[data-testid="override-item-2026"]');

    expect(item.text()).toContain("待遇口径：—");
    expect(item.text()).not.toContain("— 元/月");
  });

  it("lists existing overrides with values, remark, updated time and a delete button", () => {
    const wrapper = mountPage({ overrides: [OVERRIDE_2026] });
    const item = wrapper.get('[data-testid="override-item-2026"]');

    expect(item.text()).toContain("2026");
    expect(item.text()).toContain("13,000");
    expect(item.text()).toContain("12,010");
    expect(item.text()).toContain("假设工资增长更快");
    expect(item.text()).toContain("2026-11-26T00:00:00.000Z");
    expect(item.get(".data-source-badge").text()).toBe("用户覆盖");
    expect(item.get('[data-testid="remove-override-2026"]').text()).toBe("删除");
  });
});

describe("DataSourceBadge", () => {
  it.each([
    ["builtin", "内置官方"],
    ["override", "用户覆盖"],
    ["forecast", "系统预测"],
    ["approximate", "近似回退"],
  ])("renders the %s label", (source, label) => {
    const wrapper = mount(DataSourceBadge, { props: { source } });

    expect(wrapper.text()).toBe(label);
    expect(wrapper.classes()).toContain(`data-source-badge--${source}`);
  });

  it("gives every source a distinct class", async () => {
    const sources = ["builtin", "override", "forecast", "approximate"];
    const classes = new Set();

    for (const source of sources) {
      const wrapper = mount(DataSourceBadge, { props: { source } });
      const sourceClasses = wrapper.classes().filter((name) => name !== "data-source-badge");
      expect(sourceClasses).toHaveLength(1);
      classes.add(sourceClasses[0]);
    }

    expect(classes.size).toBe(sources.length);
  });
});

describe("advanced override integration", () => {
  it("forwards add-override from the editor to the page", async () => {
    const wrapper = mountPage();

    await wrapper.get("#override-year").setValue("2026");
    await wrapper.get("#override-contribution-wage").setValue("13000");
    await wrapper.get("#override-confirm").setValue(true);
    await wrapper.get("form").trigger("submit");
    await nextTick();

    expect(wrapper.emitted("add-override")).toEqual([
      [{ year: 2026, contributionWage: 13000, pensionBase: null, remark: "" }],
    ]);
  });
});

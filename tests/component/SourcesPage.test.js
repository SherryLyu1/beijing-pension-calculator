import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import SourcesPage from "../../src/components/SourcesPage.vue";
import SourceCitation from "../../src/components/SourceCitation.vue";
import FixedParameter from "../../src/components/FixedParameter.vue";
import FormulaNotes from "../../src/components/FormulaNotes.vue";
import { POLICY_SOURCES, getPolicySource } from "../../src/config/policySources.js";
import { WAGE_DATA_VERSION } from "../../src/data/wageData.js";

describe("SourcesPage", () => {
  it("renders all nine policy sources with titles, issuers and links", () => {
    const wrapper = mount(SourcesPage);
    const cards = wrapper.findAll('[data-testid^="source-S"]');

    expect(cards).toHaveLength(9);
    for (const source of POLICY_SOURCES) {
      const card = wrapper.get(`[data-testid="source-${source.id}"]`);
      const expectedMeta =
        [source.documentNumber, source.date]
          .filter((value) => value && value !== "—")
          .join(" · ") || "—";
      expect(card.text()).toContain(source.title);
      expect(card.text()).toContain(source.issuer);
      expect(card.text()).toContain(expectedMeta);
      expect(card.text()).toContain(source.lastVerified);
    }
  });

  it("opens every official link in a new tab safely", () => {
    const wrapper = mount(SourcesPage);
    const links = wrapper.findAll(".source-card__link");

    expect(links).toHaveLength(9);
    for (const link of links) {
      expect(link.attributes("href").startsWith("https://")).toBe(true);
      expect(link.attributes("target")).toBe("_blank");
      expect(link.attributes("rel")).toBe("noopener noreferrer");
    }
  });

  it("uses policySources URLs for the official query entries", () => {
    const wrapper = mount(SourcesPage);
    const links = wrapper.findAll(".source-links a");

    expect(links.map((link) => link.attributes("href"))).toEqual([
      getPolicySource("S06").url,
      getPolicySource("S07").url,
    ]);
  });

  it("shows the prominent policy disclaimer and data version", () => {
    const wrapper = mount(SourcesPage);

    expect(wrapper.get('[data-testid="policy-disclaimer"]').text()).toBe(
      "政策与数据可能更新，以官方发布为准。",
    );
    expect(wrapper.text()).toContain(WAGE_DATA_VERSION);
    expect(wrapper.text()).toContain("不是官方养老金核定系统");
  });
});

describe("SourceCitation", () => {
  it("links a known source to its card", () => {
    const wrapper = mount(SourceCitation, { props: { sourceId: "S01" } });
    const link = wrapper.get("a");

    expect(link.text()).toBe("依据 S01");
    expect(link.attributes("href")).toBe("#source-S01");
    expect(link.attributes("data-source-link")).toBeDefined();
    expect(link.attributes("aria-label")).toContain("国务院");
  });

  it("renders unknown ids without a link", () => {
    const wrapper = mount(SourceCitation, { props: { sourceId: "S99" } });

    expect(wrapper.find("a").exists()).toBe(false);
    expect(wrapper.text()).toBe("依据 S99");
  });
});

describe("FixedParameter citations", () => {
  it("renders a policy id as a clickable citation", () => {
    const wrapper = mount(FixedParameter, {
      props: { label: "缴费比例", value: 20, unit: "%", sourceId: "S01" },
    });

    expect(wrapper.get("a").attributes("href")).toBe("#source-S01");
  });

  it("keeps a non-policy source as plain text", () => {
    const wrapper = mount(FixedParameter, {
      props: { label: "记账利率", value: "不计算利息", sourceId: "模型简化" },
    });

    expect(wrapper.find("a").exists()).toBe(false);
    expect(wrapper.text()).toContain("依据 模型简化");
  });
});

describe("FormulaNotes", () => {
  it("lists formulas with their official citations", () => {
    const wrapper = mount(FormulaNotes);

    expect(wrapper.findAll(".formula-item")).toHaveLength(6);
    expect(wrapper.text()).toContain("基础养老金");
    expect(wrapper.text()).toContain("个人账户养老金");
    expect(wrapper.text()).toContain("最低缴费年限");
    expect(wrapper.findAll("a[data-source-link]").length).toBeGreaterThanOrEqual(6);
  });

  it("shows employee contribution rates", () => {
    const wrapper = mount(FormulaNotes, { props: { scheme: "employee" } });

    expect(wrapper.text()).toContain("个人缴费 = 缴费基数 × 8%");
    expect(wrapper.text()).toContain("单位缴费 = 缴费基数 × 16%");
  });
});

import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import FieldHelp from "../../src/components/FieldHelp.vue";

const SAMPLE_HELP = {
  summary: "怎么查？",
  paragraphs: ["第一段说明。", "第二段说明。"],
  sourceIds: ["S02"],
  entrySourceIds: ["S06", "S07"],
};

function mountHelp(props = {}) {
  return mount(FieldHelp, {
    props: {
      id: "account-balance-help",
      help: SAMPLE_HELP,
      ...props,
    },
  });
}

describe("FieldHelp", () => {
  it("renders summary and paragraphs from config", () => {
    const wrapper = mountHelp();

    expect(wrapper.get("summary").text()).toBe("怎么查？");
    expect(wrapper.text()).toContain("第一段说明。");
    expect(wrapper.text()).toContain("第二段说明。");
  });

  it("uses a native details element so keyboard toggling works", () => {
    const wrapper = mountHelp();

    expect(wrapper.element.tagName).toBe("DETAILS");
    expect(wrapper.get("summary").exists()).toBe(true);
  });

  it("links policy sources through SourceCitation", () => {
    const wrapper = mountHelp();
    const citation = wrapper.get('a[href="#source-S02"]');

    expect(citation.text()).toBe("S02");
  });

  it("renders official entry links from policySources", () => {
    const wrapper = mountHelp();
    const urls = wrapper.findAll(".field-help__entries a").map((link) => link.attributes("href"));

    expect(urls).toContain("https://si.12333.gov.cn");
    expect(urls).toContain("https://rsj.beijing.gov.cn");
  });

  it("exposes the configured id for aria-describedby", () => {
    const wrapper = mountHelp();

    expect(wrapper.attributes("id")).toBe("account-balance-help");
    expect(wrapper.attributes("data-testid")).toBeUndefined();
  });

  it("omits source paragraphs when no sources are configured", () => {
    const wrapper = mountHelp({
      help: { summary: "怎么估？", paragraphs: ["说明。"], sourceIds: [], entrySourceIds: [] },
    });

    expect(wrapper.find(".field-help__sources").exists()).toBe(false);
    expect(wrapper.find(".field-help__entries").exists()).toBe(false);
  });

  it("renders the query guide when the config references one", () => {
    const wrapper = mountHelp({
      help: { ...SAMPLE_HELP, queryGuideId: "accountBalance" },
    });

    expect(wrapper.get('[data-testid="query-guide"]').text()).toContain("个人账户储存额");
    expect(wrapper.text()).toContain("微信");
    expect(wrapper.text()).toContain("最后核对");
  });
});

import { describe, it, expect, vi, afterEach } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import QueryGuide from "../../src/components/QueryGuide.vue";
import { QUERY_GUIDES } from "../../src/config/queryGuides.js";

function mountGuide() {
  return mount(QueryGuide, { props: { guide: QUERY_GUIDES.accountBalance } });
}

async function copyFirstKeyword(wrapper) {
  await wrapper.get(".query-guide__copy").trigger("click");
  await flushPromises();
}

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(document, "execCommand");
  vi.restoreAllMocks();
});

describe("QueryGuide", () => {
  it("renders what to query, keywords and all four channels", () => {
    const wrapper = mountGuide();

    expect(wrapper.text()).toContain("个人账户储存额");
    expect(wrapper.text()).toContain("个人权益记录单");
    expect(wrapper.text()).toContain("微信");
    expect(wrapper.text()).toContain("京通");
    expect(wrapper.text()).toContain("支付宝");
    expect(wrapper.text()).toContain("市民中心");
    expect(wrapper.text()).toContain("12333");
  });

  it("links official entries through policySources and phone through tel:", () => {
    const wrapper = mountGuide();
    const hrefs = wrapper.findAll("a").map((link) => link.attributes("href"));

    expect(hrefs).toContain("https://si.12333.gov.cn");
    expect(hrefs).toContain("https://rsj.beijing.gov.cn");
    expect(hrefs).toContain("tel:12333");
  });

  it("shows the third-party notice, verification date and feedback link", () => {
    const wrapper = mountGuide();

    expect(wrapper.text()).toContain("第三方入口，数据以官方为准");
    expect(wrapper.text()).toContain("最后核对");
    expect(wrapper.text()).toContain(QUERY_GUIDES.accountBalance.lastVerified);
    expect(wrapper.get(".query-guide__feedback").attributes("href")).toContain("issues/new");
  });

  it("copies a keyword and reports success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const wrapper = mountGuide();

    await copyFirstKeyword(wrapper);

    expect(writeText).toHaveBeenCalledWith(QUERY_GUIDES.accountBalance.keywords[0]);
    expect(wrapper.get('[role="status"]').text()).toContain("已复制");
  });

  it("keeps the keyword visible when clipboard access fails", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const wrapper = mountGuide();

    await copyFirstKeyword(wrapper);

    expect(wrapper.get('[role="status"]').text()).toContain("手动选择");
    expect(wrapper.text()).toContain(QUERY_GUIDES.accountBalance.keywords[0]);
  });

  it("falls back to execCommand when the clipboard API is unavailable", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    const execCommand = vi.fn(() => true);
    Object.defineProperty(document, "execCommand", { configurable: true, value: execCommand });
    const wrapper = mountGuide();

    await copyFirstKeyword(wrapper);

    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(wrapper.get('[role="status"]').text()).toContain("已复制");
  });
});

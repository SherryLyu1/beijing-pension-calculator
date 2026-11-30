import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import GettingStarted from "../../src/components/GettingStarted.vue";

describe("GettingStarted", () => {
  it("renders three steps with official entry links", () => {
    const wrapper = mount(GettingStarted);
    const steps = wrapper.findAll("li");

    expect(steps).toHaveLength(3);
    expect(steps[0].text()).toContain("查个人权益记录单");
    expect(steps[1].text()).toContain("填历史年限");
    expect(steps[2].text()).toContain("选未来缴费策略");

    const hrefs = wrapper.findAll("a").map((link) => link.attributes("href"));
    expect(hrefs).toContain("https://si.12333.gov.cn");
    expect(hrefs).toContain("https://rsj.beijing.gov.cn");
  });
});

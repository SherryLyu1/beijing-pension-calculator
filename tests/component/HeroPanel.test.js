import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import HeroPanel from "../../src/components/HeroPanel.vue";

describe("HeroPanel", () => {
  it("shows the value proposition, trust points and visual", () => {
    const wrapper = mount(HeroPanel);

    expect(wrapper.text()).toContain("你退休后");
    expect(wrapper.text()).toContain("每月能领多少");
    expect(wrapper.text()).toContain("北京官方数据");
    expect(wrapper.text()).toContain("本地计算，不上传");
    expect(wrapper.text()).toContain("免费，无需登录");
    expect(wrapper.find("svg").exists()).toBe(true);
    expect(wrapper.find('[data-testid="hero-cta"]').exists()).toBe(true);
  });

  it("emits start from the CTA", async () => {
    const wrapper = mount(HeroPanel);

    await wrapper.get('[data-testid="hero-cta"]').trigger("click");

    expect(wrapper.emitted("start")).toHaveLength(1);
  });
});

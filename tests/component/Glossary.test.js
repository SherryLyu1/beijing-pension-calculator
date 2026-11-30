import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import GlossarySection from "../../src/components/GlossarySection.vue";
import { GLOSSARY_IDS } from "../../src/config/glossary.js";

describe("GlossarySection", () => {
  it("renders an expandable list with every configured term", () => {
    const wrapper = mount(GlossarySection);

    expect(wrapper.element.tagName).toBe("DETAILS");
    expect(wrapper.get("summary").text()).toBe("术语表");
    expect(wrapper.findAll("dt")).toHaveLength(GLOSSARY_IDS.length);
    expect(wrapper.text()).toContain("缴费基数");
    expect(wrapper.text()).toContain("回本年限");
  });
});

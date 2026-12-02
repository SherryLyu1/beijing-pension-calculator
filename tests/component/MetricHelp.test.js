import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import MetricHelp from "../../src/components/MetricHelp.vue";
import { METRIC_HELP } from "../../src/config/metricHelp.js";

function mountHelp(props = {}) {
  return mount(MetricHelp, {
    props: {
      id: "basic-pension-help",
      help: METRIC_HELP.basicPension,
      ...props,
    },
  });
}

describe("MetricHelp", () => {
  it("renders a collapsed explanation with source citation", () => {
    const wrapper = mountHelp();

    expect(wrapper.element.tagName).toBe("DETAILS");
    expect(wrapper.element.open).toBe(false);
    expect(wrapper.get("summary").text()).toBe("怎么算？");
    expect(wrapper.text()).toContain("基础养老金");
    expect(wrapper.get('a[href="#source-S01"]').exists()).toBe(true);
  });

  it("exposes the id for aria-describedby", () => {
    const wrapper = mountHelp();

    expect(wrapper.attributes("id")).toBe("basic-pension-help");
  });
});

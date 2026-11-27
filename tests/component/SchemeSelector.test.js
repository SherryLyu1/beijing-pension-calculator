import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import SchemeSelector from "../../src/components/SchemeSelector.vue";

describe("SchemeSelector", () => {
  it("renders both schemes and emits the selected value", async () => {
    const wrapper = mount(SchemeSelector, { props: { modelValue: "flexible" } });
    const employee = wrapper.get('input[value="employee"]');

    await employee.setValue(true);

    expect(wrapper.emitted("update:modelValue")).toEqual([["employee"]]);
    expect(wrapper.text()).toContain("职工养老");
    expect(wrapper.text()).toContain("个人 8% + 单位 16%");
  });
});

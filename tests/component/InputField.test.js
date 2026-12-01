import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import InputField from "../../src/components/InputField.vue";

function mountField(props = {}) {
  return mount(InputField, {
    props: {
      id: "test-field",
      label: "测试字段",
      modelValue: null,
      ...props,
    },
  });
}

describe("InputField", () => {
  it("scales display values without floating-point artifacts", () => {
    const coefficient = mountField({ modelValue: 0.6, displayScale: 100 });
    expect(coefficient.get("input").element.value).toBe("60");

    const growthRate = mountField({ modelValue: 0.02, displayScale: 100 });
    expect(growthRate.get("input").element.value).toBe("2");
  });

  it("emits scaled values back to the model", async () => {
    const wrapper = mountField({ modelValue: 0.6, displayScale: 100 });

    await wrapper.get("input").setValue("100");

    expect(wrapper.emitted("update:modelValue")).toEqual([[1]]);
  });

  it("emits null for empty input", async () => {
    const wrapper = mountField({ modelValue: 0.6 });

    await wrapper.get("input").setValue("");

    expect(wrapper.emitted("update:modelValue")).toEqual([[null]]);
  });

  it("emits null when the input is not a number", async () => {
    const wrapper = mountField({ type: "text", modelValue: 1 });

    await wrapper.get("input").setValue("abc");

    expect(wrapper.emitted("update:modelValue")).toEqual([[null]]);
  });

  it("links errors through aria attributes", () => {
    const wrapper = mountField({ error: "请输入出生年份" });
    const input = wrapper.get("input");

    expect(input.attributes("aria-invalid")).toBe("true");
    expect(input.attributes("aria-describedby")).toBe("test-field-error");
    expect(wrapper.get("#test-field-error").text()).toBe("请输入出生年份");
  });

  it("does not mark valid input as invalid", () => {
    const wrapper = mountField({ modelValue: 1991 });
    const input = wrapper.get("input");

    expect(input.attributes("aria-invalid")).toBe("false");
    expect(input.attributes("aria-describedby")).toBeUndefined();
  });

  it("marks required fields", () => {
    const wrapper = mountField({ required: true });

    expect(wrapper.get("input").attributes("required")).toBeDefined();
    expect(wrapper.get("label").text()).toContain("*");
    expect(wrapper.get("label").text()).toContain("（必填）");
  });

  it("links help text through aria-describedby", () => {
    const wrapper = mountField({ helpId: "test-field-help" });

    expect(wrapper.get("input").attributes("aria-describedby")).toBe("test-field-help");
  });

  it("combines error and help ids in aria-describedby", () => {
    const wrapper = mountField({ error: "请输入出生年份", helpId: "test-field-help" });

    expect(wrapper.get("input").attributes("aria-describedby")).toBe(
      "test-field-error test-field-help",
    );
  });

  it("does not render a tag by default", () => {
    const wrapper = mountField();

    expect(wrapper.find(".tag").exists()).toBe(false);
  });

  it("renders an optional tag when provided", () => {
    const wrapper = mountField({ tag: "可选" });

    expect(wrapper.get(".tag").text()).toBe("可选");
  });

  it("marks optional inputs for visual distinction", () => {
    const wrapper = mountField({ optional: true });

    expect(wrapper.classes()).toContain("input-field--optional");
  });

  it("keeps required inputs unmarked", () => {
    const wrapper = mountField();

    expect(wrapper.classes()).not.toContain("input-field--optional");
  });
});

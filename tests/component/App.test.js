import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import App from "../../src/App.vue";

describe("App", () => {
  it("renders the tool title", () => {
    const wrapper = mount(App);
    expect(wrapper.get("h1").text()).toBe("北京灵活就业人员养老金测算工具");
  });
});

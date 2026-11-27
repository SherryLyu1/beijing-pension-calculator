import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const css = readFileSync(resolve(process.cwd(), "src/styles/print.css"), "utf8");

describe("print styles", () => {
  it("scopes rules to print and defines an A4 page", () => {
    expect(css).toContain("@media print");
    expect(css).toContain("@page");
    expect(css).toContain("size: A4");
  });

  it("hides navigation, buttons and editable controls", () => {
    for (const selector of [".tabs", ".actions", ".input-field", ".override-editor", ".button"]) {
      expect(css).toContain(selector);
    }
    expect(css).toContain("display: none !important");
  });

  it("forces all three panels to print", () => {
    expect(css).toContain("#panel-calc");
    expect(css).toContain("#panel-data");
    expect(css).toContain("#panel-sources");
    expect(css).toContain("display: block !important");
  });

  it("keeps tables and source cards from breaking awkwardly", () => {
    expect(css).toContain("display: table-header-group");
    expect(css).toContain("break-inside: avoid");
    expect(css).toContain("break-after: avoid");
  });
});

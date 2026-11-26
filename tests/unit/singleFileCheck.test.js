import { describe, expect, it } from "vitest";
import { findExternalAsset, findUnexpectedDistFiles } from "../../scripts/singleFileCheck.mjs";

describe("findExternalAsset", () => {
  it.each([
    ["double-quoted https script", '<script src="https://cdn.example.com/app.js"></script>'],
    ["single-quoted http script", "<script src='http://cdn.example.com/app.js'></script>"],
    ["unquoted https script", "<script src=https://cdn.example.com/app.js></script>"],
    ["protocol-relative script", '<script src="//cdn.example.com/app.js"></script>'],
    ["whitespace around equals", '<script src = "https://cdn.example.com/app.js"></script>'],
    ["external stylesheet", '<link rel="stylesheet" href="https://cdn.example.com/app.css">'],
    ["protocol-relative stylesheet", "<link href='//cdn.example.com/app.css' rel='stylesheet'>"],
  ])("fails for %s", (_label, html) => {
    expect(findExternalAsset(html)).not.toBeNull();
  });

  it.each([
    ["local script", '<script src="./assets/x.js"></script>'],
    ["local stylesheet", '<link rel="stylesheet" href="./assets/x.css">'],
    ["data-src attribute", '<script data-src="https://cdn.example.com/app.js"></script>'],
    ["inline script", "<script>console.log('ok')</script>"],
  ])("passes for %s", (_label, html) => {
    expect(findExternalAsset(html)).toBeNull();
  });

  it("returns the matched opening tag snippet", () => {
    const snippet = '<script src="https://cdn.example.com/app.js">';
    expect(findExternalAsset(`<main>${snippet}</script></main>`)).toBe(snippet);
  });
});

describe("findUnexpectedDistFiles", () => {
  it.each([
    ["only index.html", ["index.html"], []],
    [
      "extra js and css files",
      ["index.html", "assets/app.js", "assets/app.css"],
      ["assets/app.js", "assets/app.css"],
    ],
    ["no index.html", ["assets/app.js"], ["assets/app.js"]],
  ])("reports unexpected entries when %s", (_label, files, expected) => {
    expect(findUnexpectedDistFiles(files)).toEqual(expected);
  });
});

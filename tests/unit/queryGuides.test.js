import { describe, it, expect } from "vitest";
import {
  QUERY_GUIDES,
  QUERY_GUIDE_IDS,
  QUERY_GUIDE_FEEDBACK_URL,
  getQueryGuide,
} from "../../src/config/queryGuides.js";
import { getPolicySource } from "../../src/config/policySources.js";

const EXPECTED_GUIDES = ["retirementAge", "accountBalance"];
const CHANNEL_TYPES = ["official", "wechat", "alipay", "phone"];

describe("queryGuides", () => {
  it("contains the two initial guides in display order", () => {
    expect(QUERY_GUIDE_IDS).toEqual(EXPECTED_GUIDES);
    expect(new Set(QUERY_GUIDE_IDS).size).toBe(EXPECTED_GUIDES.length);
  });

  it("has the fields required by the query assistant", () => {
    for (const id of EXPECTED_GUIDES) {
      const guide = QUERY_GUIDES[id];

      expect(guide.id, id).toBeTruthy();
      expect(guide.title.trim(), id).not.toBe("");
      expect(guide.what.trim(), id).not.toBe("");
      expect(guide.keywords.length, id).toBeGreaterThan(0);
      expect(guide.channels.length, id).toBeGreaterThan(0);
      expect(guide.fallback.trim(), id).not.toBe("");
    }
  });

  it("supports official, WeChat, Alipay and phone channels", () => {
    for (const id of EXPECTED_GUIDES) {
      const types = QUERY_GUIDES[id].channels.map((channel) => channel.type);

      expect(types, id).toEqual(CHANNEL_TYPES);

      for (const channel of QUERY_GUIDES[id].channels) {
        if (channel.type === "wechat" || channel.type === "alipay") {
          expect(channel.searchTerms.length, `${id}.${channel.type}`).toBeGreaterThan(0);
          expect(
            channel.searchTerms.every((term) => typeof term === "string" && term.trim() !== ""),
            `${id}.${channel.type}`,
          ).toBe(true);
        }
        if (channel.type === "phone") {
          expect(channel.value, `${id}.phone`).toBe("12333");
        }
      }
    }
  });

  it("resolves every official entry through policySources", () => {
    for (const id of EXPECTED_GUIDES) {
      for (const sourceId of QUERY_GUIDES[id].entrySourceIds) {
        expect(getPolicySource(sourceId), `${id} -> ${sourceId}`).not.toBeNull();
      }
    }
  });

  it("keeps URLs out of the copy and uses a valid verification date", () => {
    for (const id of EXPECTED_GUIDES) {
      const guide = QUERY_GUIDES[id];

      expect(guide.what, id).not.toMatch(/https?:\/\//);
      expect(guide.fallback, id).not.toMatch(/https?:\/\//);
      expect(guide.lastVerified, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    expect(QUERY_GUIDE_FEEDBACK_URL).toContain("github.com");
    expect(QUERY_GUIDE_FEEDBACK_URL).toContain("issues/new");
  });

  it("is frozen and resolves known guides only", () => {
    expect(Object.isFrozen(QUERY_GUIDES)).toBe(true);

    for (const id of EXPECTED_GUIDES) {
      expect(Object.isFrozen(QUERY_GUIDES[id]), id).toBe(true);
      expect(getQueryGuide(id), id).toBe(QUERY_GUIDES[id]);
    }

    expect(getQueryGuide("unknownGuide")).toBeNull();
  });
});

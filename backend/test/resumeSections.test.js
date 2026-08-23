const { reconcileSectionOrder, FIXED_SECTION_KEYS, customKey, isCustomKey } = require("../src/utils/resumeSections");

describe("customKey / isCustomKey", () => {
  it("round-trips an id through customKey/isCustomKey", () => {
    const key = customKey("abc123");
    expect(key).toBe("custom:abc123");
    expect(isCustomKey(key)).toBe(true);
    expect(isCustomKey("summary")).toBe(false);
    expect(isCustomKey(undefined)).toBe(false);
  });
});

describe("reconcileSectionOrder", () => {
  it("appends any fixed section missing from the given order", () => {
    const order = reconcileSectionOrder(["summary"], []);
    for (const key of FIXED_SECTION_KEYS) {
      expect(order).toContain(key);
    }
    expect(order[0]).toBe("summary");
  });

  it("preserves the caller's relative order for keys already present", () => {
    const custom = ["skills", "summary", "experience"];
    const order = reconcileSectionOrder(custom, []);
    expect(order.indexOf("skills")).toBeLessThan(order.indexOf("summary"));
    expect(order.indexOf("summary")).toBeLessThan(order.indexOf("experience"));
  });

  it("deduplicates repeated keys", () => {
    const order = reconcileSectionOrder(["summary", "summary", "skills"], []);
    expect(order.filter((k) => k === "summary").length).toBe(1);
  });

  it("adds an entry for a custom section not yet in the order", () => {
    const customSections = [{ _id: "id1", title: "Volunteer" }];
    const order = reconcileSectionOrder(["summary"], customSections);
    expect(order).toContain("custom:id1");
  });

  it("drops stale custom: references whose section no longer exists", () => {
    const order = reconcileSectionOrder(["summary", "custom:deleted-id"], []);
    expect(order).not.toContain("custom:deleted-id");
  });

  it("keeps a still-existing custom section's position stable across saves", () => {
    const customSections = [{ _id: "id1", title: "Volunteer" }, { _id: "id2", title: "Publications" }];
    const first = reconcileSectionOrder(["summary", "custom:id1", "skills", "custom:id2"], customSections);
    const second = reconcileSectionOrder(first, customSections);
    expect(second).toEqual(first);
  });

  it("ignores unrecognized/garbage keys", () => {
    const order = reconcileSectionOrder(["summary", "not-a-real-section", "custom:"], []);
    expect(order).not.toContain("not-a-real-section");
  });
});

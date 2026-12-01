import { describe, expect, it } from "vitest";
import { isEmptyEngineer } from "@/lib/acts-adder";

describe("engineer add link", () => {
  it("refuses a completely empty engineer", () => {
    expect(isEmptyEngineer({ name: " ", services: [], projects: [] })).toBe(true);
  });
  it("saves with any single field filled (all fields optional)", () => {
    expect(isEmptyEngineer({ phone: "777123456" })).toBe(false);
    expect(isEmptyEngineer({ services: ["دعم Deye"] })).toBe(false);
    expect(isEmptyEngineer({ photo_url: "https://x.test/a.jpg" })).toBe(false);
  });
});

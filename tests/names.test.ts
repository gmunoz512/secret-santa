import { describe, expect, it } from "vitest";
import { cleanName, nameProblem } from "../src/lib/names";

const people = [
  { id: "o", name: "German Munoz" },
  { id: "a", name: "Test" },
  { id: "b", name: "Test1" },
];

describe("participant names", () => {
  it("trims and collapses spaces", () => {
    expect(cleanName("  Ana   María ")).toBe("Ana María");
  });
  it("accepts a new unique name", () => {
    expect(nameProblem("Dana R", people, "a")).toBeNull();
  });
  it("lets someone change only the case of their own name", () => {
    expect(nameProblem("TEST", people, "a")).toBeNull();
  });
  it("rejects a name another person already has, ignoring case and spaces", () => {
    expect(nameProblem("  test1 ", people, "a")).toMatch(/already in/);
    expect(nameProblem("german   munoz", people, "a")).toMatch(/Someone called German Munoz/);
  });
  it("rejects empty and over-long names", () => {
    expect(nameProblem("   ", people, "a")).toBe("Type a name.");
    expect(nameProblem("x".repeat(61), people, "a")).toMatch(/up to 60/);
  });
});

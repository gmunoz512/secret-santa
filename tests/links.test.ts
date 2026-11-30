import { describe, expect, it } from "vitest";
import { routeForPastedLink } from "../src/lib/links";

describe("Have a link? Paste it", () => {
  it("opens a private link", () => {
    expect(routeForPastedLink(" https://santaclaude.vercel.app/p/9kpvFLsrY_tRtetQHe_dSNqY ")).toBe("/p/9kpvFLsrY_tRtetQHe_dSNqY");
  });
  it("opens invite and personal invite links, lower-cased", () => {
    expect(routeForPastedLink("santaclaude.vercel.app/join/VAJSKPJ7")).toBe("/join/vajskpj7");
    expect(routeForPastedLink("https://santaclaude.vercel.app/claim/qntadn8d")).toBe("/claim/qntadn8d");
    // links sent before and after the rename both open
    expect(routeForPastedLink("https://santaclo.app/p/9kpvFLsrY_tRtetQHe_dSNqY")).toBe("/p/9kpvFLsrY_tRtetQHe_dSNqY");
    expect(routeForPastedLink("santaclo.app/join/VAJSKPJ7")).toBe("/join/vajskpj7");
  });
  it("accepts a bare 8-character invite code", () => {
    expect(routeForPastedLink("vajskpj7")).toBe("/join/vajskpj7");
  });
  it("rejects anything else", () => {
    expect(routeForPastedLink("https://example.com/hello")).toBeNull();
    expect(routeForPastedLink("")).toBeNull();
  });
});

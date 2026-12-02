import { describe, expect, it } from "vitest";
import { carryUrl, receiveCarry, savedEntries } from "../src/lib/carry";

function mem(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    m,
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
}
const list = (...tokens: string[]) => JSON.stringify(tokens.map((t, i) => ({ token: t, name: `X${t}`, me: "German", savedAt: i })));

describe("moving saved data to santaclo.app", () => {
  it("carries only this app's keys and keeps the path, query and original fragment", () => {
    const old = mem({ "santaclaude:exchanges": list("aaa"), "santaclaude:name": "Germán ✨", other: "x" });
    const url = carryUrl({ pathname: "/wishes", search: "?add=1", hash: "#tok" }, savedEntries(old));
    expect(url.startsWith("https://santaclo.app/wishes?add=1#carry=")).toBe(true);
    const here = mem();
    expect(receiveCarry(new URL(url).hash, here)).toBe("#tok");
    expect(here.getItem("santaclaude:name")).toBe("Germán ✨");
    expect(here.getItem("other")).toBeNull();
    expect(here.getItem("santaclaude:exchanges")).toBeNull();
  });
  it("does not transfer exchange links and never overwrites existing preferences", () => {
    const url = carryUrl({ pathname: "/", search: "", hash: "" }, savedEntries(mem({ "santaclaude:exchanges": list("aaa", "bbb"), "santaclaude:name": "Old" })));
    const here = mem({ "santaclaude:exchanges": list("bbb", "ccc"), "santaclaude:name": "New" });
    expect(receiveCarry(new URL(url).hash, here)).toBe("");
    expect(JSON.parse(here.getItem("santaclaude:exchanges")!).map((s: { token: string }) => s.token)).toEqual(["bbb", "ccc"]);
    expect(here.getItem("santaclaude:name")).toBe("New");
  });
  it("redirects without a payload when nothing is saved, and ignores junk", () => {
    expect(carryUrl({ pathname: "/p/abc", search: "", hash: "" }, [])).toBe("https://santaclo.app/p/abc");
    expect(receiveCarry("#tok", mem())).toBeNull();
    const here = mem();
    expect(receiveCarry("#carry=!!notbase64", here)).toBe("");
    expect(here.length).toBe(0);
  });
});

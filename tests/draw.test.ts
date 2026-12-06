import { describe, expect, it } from "vitest";
import {
  DrawError,
  drawNames,
  isValidDraw,
  type Exclusion,
} from "../supabase/functions/_shared/draw.ts";

const people = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

// Small deterministic RNG so failures are reproducible.
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

function expectDrawError(fn: () => unknown, code: DrawError["code"]) {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(DrawError);
    expect((e as DrawError).code).toBe(code);
    return e as DrawError;
  }
  throw new Error("expected a DrawError");
}

describe("drawNames", () => {
  it("gives everyone exactly one giftee and never themselves", () => {
    for (let n = 3; n <= 40; n++) {
      for (let seed = 0; seed < 25; seed++) {
        const ids = people(n);
        const pairs = drawNames(ids, [], seeded(seed * 97 + n));
        expect(isValidDraw(ids, [], pairs)).toBe(true);
        for (const p of pairs) expect(p.giver).not.toBe(p.receiver);
      }
    }
  });

  it("respects exclusions in both directions", () => {
    const ids = ["ana", "ben", "cy", "dee", "eli", "fay"];
    const exclusions: Exclusion[] = [
      ["ana", "ben"],
      ["cy", "dee"],
      ["eli", "fay"],
    ];
    for (let seed = 0; seed < 500; seed++) {
      const pairs = drawNames(ids, exclusions, seeded(seed));
      expect(isValidDraw(ids, exclusions, pairs)).toBe(true);
      for (const { giver, receiver } of pairs) {
        for (const [a, b] of exclusions) {
          expect([giver, receiver].sort()).not.toEqual([a, b].sort());
        }
      }
    }
  });

  it("is actually random across runs", () => {
    const ids = people(6);
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const pairs = drawNames(ids, [], seeded(seed));
      seen.add(pairs.map((p) => `${p.giver}>${p.receiver}`).sort().join(","));
    }
    expect(seen.size).toBeGreaterThan(20);
  });

  it("prefers one big loop so nobody just swaps gifts", () => {
    const ids = people(8);
    for (let seed = 0; seed < 100; seed++) {
      const pairs = drawNames(ids, [], seeded(seed));
      const next = new Map(pairs.map((p) => [p.giver, p.receiver]));
      let at = ids[0];
      let steps = 0;
      do {
        at = next.get(at)!;
        steps++;
      } while (at !== ids[0]);
      expect(steps).toBe(ids.length);
    }
  });

  it("works for the smallest group of three", () => {
    const ids = ["a", "b", "c"];
    for (let seed = 0; seed < 50; seed++) {
      expect(isValidDraw(ids, [], drawNames(ids, [], seeded(seed)))).toBe(true);
    }
  });

  it("falls back to pairs when one big loop is impossible", () => {
    const ids = ["a", "b", "c", "d"];
    const exclusions: Exclusion[] = [
      ["a", "c"],
      ["a", "d"],
      ["b", "c"],
      ["b", "d"],
    ];
    // a and b can only draw each other; c and d can only draw each other.
    for (let seed = 0; seed < 50; seed++) {
      const pairs = drawNames(ids, exclusions, seeded(seed));
      expect(isValidDraw(ids, exclusions, pairs)).toBe(true);
    }
  });

  it("ignores duplicate ids", () => {
    const pairs = drawNames(["a", "b", "c", "a"], [], seeded(3));
    expect(pairs).toHaveLength(3);
  });

  it("needs at least three people", () => {
    expectDrawError(() => drawNames([]), "too_few");
    expectDrawError(() => drawNames(["a", "b"]), "too_few");
  });

  it("names the person who has no one left to draw", () => {
    const err = expectDrawError(
      () => drawNames(["a", "b", "c", "d"], [["a", "b"], ["a", "c"], ["a", "d"]]),
      "no_options",
    );
    expect(err.people).toEqual(["a"]);
  });

  it("errors clearly when exclusions make a draw impossible", () => {
    // Everyone has options, but b, c and d can only give to a.
    const ids = ["a", "b", "c", "d"];
    const exclusions: Exclusion[] = [
      ["b", "c"],
      ["b", "d"],
      ["c", "d"],
    ];
    expectDrawError(() => drawNames(ids, exclusions, seeded(9)), "impossible");
  });

  it("handles a large group quickly", () => {
    const ids = people(100);
    const exclusions: Exclusion[] = ids.slice(0, 50).map((id, i) => [id, ids[i + 50]]);
    const start = Date.now();
    const pairs = drawNames(ids, exclusions, seeded(42));
    expect(isValidDraw(ids, exclusions, pairs)).toBe(true);
    expect(Date.now() - start).toBeLessThan(1000);
  });
});

describe("isValidDraw", () => {
  const ids = ["a", "b", "c"];
  it("rejects self draws, missing people and exclusions", () => {
    expect(isValidDraw(ids, [], [{ giver: "a", receiver: "b" }, { giver: "b", receiver: "c" }, { giver: "c", receiver: "a" }])).toBe(true);
    expect(isValidDraw(ids, [], [{ giver: "a", receiver: "a" }, { giver: "b", receiver: "c" }, { giver: "c", receiver: "b" }])).toBe(false);
    expect(isValidDraw(ids, [], [{ giver: "a", receiver: "b" }, { giver: "b", receiver: "a" }])).toBe(false);
    expect(isValidDraw(ids, [["a", "b"]], [{ giver: "a", receiver: "b" }, { giver: "b", receiver: "c" }, { giver: "c", receiver: "a" }])).toBe(false);
    expect(isValidDraw(ids, [], [{ giver: "a", receiver: "b" }, { giver: "b", receiver: "b" }, { giver: "c", receiver: "a" }])).toBe(false);
  });
});


describe("previous-match prevention", () => {
  it("blocks only the previous direction while preserving ordinary mutual exclusions", () => {
    const ids = ["a","b","c"];
    const previous: Exclusion[] = [["a","b"],["b","c"],["c","a"]];
    for (let seed = 0; seed < 20; seed++) {
      const pairs = drawNames(ids, [], seeded(seed), previous);
      expect(isValidDraw(ids, [], pairs, previous)).toBe(true);
      expect(pairs.find(p => p.giver === "a")?.receiver).toBe("c");
      expect(pairs.find(p => p.giver === "b")?.receiver).toBe("a");
    }
    const error = expectDrawError(() => drawNames(ids, [["a","c"]], seeded(1), previous), "impossible");
    expect(error.people).toEqual([]);
    expect(error.message).toMatch(/previous-match rule/);
  });
  it("ignores historical endpoints not in the new draw", () => {
    const ids = ["a","b","c","d"];
    const previous: Exclusion[] = [["a","missing"],["missing","b"]];
    expect(isValidDraw(ids, [], drawNames(ids, [], seeded(7), previous), previous)).toBe(true);
  });
  it("blocks accumulated pairs across two years", () => {
    const ids = ["a", "b", "c", "d", "e"];
    const year1: Exclusion[] = [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "a"]];
    const year2: Exclusion[] = [["a", "c"], ["c", "e"], ["e", "b"], ["b", "d"], ["d", "a"]];
    const previous = [...year1, ...year2];
    for (let seed = 0; seed < 20; seed++) {
      const pairs = drawNames(ids, [], seeded(seed), previous);
      expect(isValidDraw(ids, [], pairs, previous)).toBe(true);
      for (const p of pairs) {
        expect(previous).not.toContainEqual([p.giver, p.receiver]);
      }
    }
  });
  it("frees the pairs of a member who left, and still avoids last year for the rest", () => {
    const ids = ["a", "b", "c", "d"];
    // Last year's cycle ran through "e", who left. Their pairs drop out;
    // the pairs among the four who stayed still stay blocked.
    const previous: Exclusion[] = [["a", "b"], ["b", "c"], ["c", "d"], ["d", "e"], ["e", "a"]];
    for (let seed = 0; seed < 20; seed++) {
      const pairs = drawNames(ids, [], seeded(seed), previous);
      expect(isValidDraw(ids, [], pairs, previous)).toBe(true);
      for (const p of pairs) {
        expect([p.giver, p.receiver]).not.toEqual(["a", "b"]);
        expect([p.giver, p.receiver]).not.toEqual(["b", "c"]);
        expect([p.giver, p.receiver]).not.toEqual(["c", "d"]);
      }
    }
  });
  it("draws the reverse cycle when a group shrinks to three with a full prior cycle", () => {
    const ids = ["a", "b", "c"];
    const previous: Exclusion[] = [["a", "b"], ["b", "c"], ["c", "a"]];
    for (let seed = 0; seed < 20; seed++) {
      const pairs = drawNames(ids, [], seeded(seed), previous);
      expect(isValidDraw(ids, [], pairs, previous)).toBe(true);
      expect(pairs).toEqual(expect.arrayContaining([
        { giver: "a", receiver: "c" },
        { giver: "c", receiver: "b" },
        { giver: "b", receiver: "a" },
      ]));
    }
  });
  it("says the previous-match rule leaves no valid draw when one person has nobody left", () => {
    const ids = ["a", "b", "c"];
    const previous: Exclusion[] = [["a", "b"], ["a", "c"]];
    const error = expectDrawError(() => drawNames(ids, [], seeded(1), previous), "impossible");
    expect(error.message).toMatch(/previous-match rule/);
  });
});

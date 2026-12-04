import { describe, expect, it } from "vitest";
import { runDueDraws, type Rpc } from "../supabase/functions/_shared/scheduled";
import { findImage, isPublicIp, isSafeUrl } from "../supabase/functions/_shared/preview";

type Ex = { people: { id: string; name: string }[]; exclusions: [string, string][]; prior_matches?: [string,string][]; drawn?: { giver: string; receiver: string }[]; error?: string };

function fakeDb(exchanges: Record<string, Ex>): { rpc: Rpc; db: Record<string, Ex> } {
  const rpc: Rpc = async (fn, args = {}) => {
    const id = args.p_exchange as string;
    switch (fn) {
      case "due_draws":
        return { data: Object.keys(exchanges).filter((k) => !exchanges[k].drawn), error: null };
      case "draw_inputs_by_id":
        return { data: { people: exchanges[id].people, exclusions: exchanges[id].exclusions, prior_matches: exchanges[id].prior_matches }, error: null };
      case "save_draw_by_id":
        exchanges[id].drawn = args.p_pairs as Ex["drawn"];
        return { data: null, error: null };
      case "set_draw_error":
        exchanges[id].error = args.p_message as string;
        return { data: null, error: null };
    }
    return { data: null, error: { message: `unknown ${fn}` } };
  };
  return { rpc, db: exchanges };
}

const people = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Person ${i}` }));

describe("scheduled draws", () => {
  it("draws every due exchange with a valid assignment", async () => {
    const { rpc, db } = fakeDb({ a: { people: people(4), exclusions: [["p0", "p1"]] }, b: { people: people(3), exclusions: [] } });
    const res = await runDueDraws(rpc);
    expect(res.drawn.sort()).toEqual(["a", "b"]);
    for (const ex of Object.values(db)) {
      const givers = new Set(ex.drawn!.map((p) => p.giver));
      const receivers = new Set(ex.drawn!.map((p) => p.receiver));
      expect(givers.size).toBe(ex.people.length);
      expect(receivers.size).toBe(ex.people.length);
      expect(ex.drawn!.every((p) => p.giver !== p.receiver)).toBe(true);
    }
    expect(db.a.drawn!.some((p) => (p.giver === "p0" && p.receiver === "p1") || (p.giver === "p1" && p.receiver === "p0"))).toBe(false);
  });

  it("records a readable error instead of drawing when it can't", async () => {
    const { rpc, db } = fakeDb({
      small: { people: people(2), exclusions: [] },
      stuck: { people: people(3), exclusions: [["p0", "p1"], ["p0", "p2"]] },
    });
    const res = await runDueDraws(rpc);
    expect(res.drawn).toEqual([]);
    expect(db.small.error).toMatch(/at least 3 people/);
    expect(db.stuck.error).toMatch(/Person 0 can't be matched/);
    expect(db.small.drawn).toBeUndefined();
  });
});

describe("link preview safety", () => {
  it("only allows public http(s) URLs", () => {
    expect(isSafeUrl("https://www.etsy.com/listing/1")).not.toBeNull();
    for (const bad of ["ftp://x.com", "http://localhost/", "http://127.0.0.1/", "http://10.0.0.5/a", "http://169.254.169.254/latest",
      "http://192.168.1.1", "https://user:pw@shop.com", "http://shop.com:8080/", "http://intranet", "http://[::1]/"]) {
      expect(isSafeUrl(bad), bad).toBeNull();
    }
    expect(isPublicIp("172.20.1.1")).toBe(false);
    expect(isPublicIp("8.8.8.8")).toBe(true);
  });

  it("finds og:image and resolves it to https", () => {
    const html = `<head><meta content="/img/p.jpg" property="og:image"><meta name="twitter:image" content="https://cdn.x/t.jpg"></head>`;
    expect(findImage(html, "https://shop.example.com/item")).toBe("https://shop.example.com/img/p.jpg");
    expect(findImage(`<meta name="twitter:image" content="http://cdn.x/t.jpg?a=1&amp;b=2">`, "https://s.example.com")).toBe("https://cdn.x/t.jpg?a=1&b=2");
    expect(findImage("<p>no meta</p>", "https://s.example.com")).toBeNull();
  });
});


it("prevents historical matches in scheduled draws too", async () => {
  const previous: [string,string][] = [["p0","p1"],["p1","p2"],["p2","p0"]];
  const { rpc, db } = fakeDb({ a: { people: people(3), exclusions: [], prior_matches: previous } });
  expect((await runDueDraws(rpc)).drawn).toEqual(["a"]);
  expect(db.a.drawn?.every(p => !previous.some(([g,r]) => p.giver === g && p.receiver === r))).toBe(true);
});

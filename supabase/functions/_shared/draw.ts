// Secret Santa draw. Pure TypeScript with no imports so it runs unchanged in
// the Deno edge function and in the Node test suite (tests/draw.test.ts).
//
// Guarantees (enforced by tests and re-checked in SQL by public.save_draw):
// - everyone gives exactly one gift and receives exactly one gift
// - nobody draws themselves
// - no exclusion pair is drawn in either direction
// - if no valid draw exists, a DrawError explains why instead of looping

export type Pair = { giver: string; receiver: string };
export type Exclusion = readonly [string, string];
export type DrawErrorCode = "too_few" | "no_options" | "impossible";

export class DrawError extends Error {
  constructor(
    public readonly code: DrawErrorCode,
    message: string,
    public readonly people: string[] = [],
  ) {
    super(message);
    this.name = "DrawError";
  }
}

const MIN_PEOPLE = 3;
const CYCLE_STEP_BUDGET = 50_000;

type Rng = () => number;

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function buildAllowed(exclusions: readonly Exclusion[], priorMatches: readonly Exclusion[] = []) {
  const blocked = new Set(exclusions.map(([a, b]) => pairKey(a, b)));
  const directed = new Set(priorMatches.map(([a, b]) => `${a}|${b}`));
  return (giver: string, receiver: string) =>
    giver !== receiver && !blocked.has(pairKey(giver, receiver)) && !directed.has(`${giver}|${receiver}`);
}

/** True when `pairs` is a complete, valid draw for `ids` under `exclusions`. */
export function isValidDraw(
  ids: readonly string[],
  exclusions: readonly Exclusion[],
  pairs: readonly Pair[],
  priorMatches: readonly Exclusion[] = [],
): boolean {
  const people = new Set(ids);
  if (pairs.length !== people.size) return false;
  const allowed = buildAllowed(exclusions, priorMatches);
  const givers = new Set<string>();
  const receivers = new Set<string>();
  for (const { giver, receiver } of pairs) {
    if (!people.has(giver) || !people.has(receiver)) return false;
    if (!allowed(giver, receiver)) return false;
    givers.add(giver);
    receivers.add(receiver);
  }
  return givers.size === people.size && receivers.size === people.size;
}

/**
 * Try for one big loop (A→B→C→…→A) so no two people simply swap gifts.
 * Randomised depth-first search with a step budget; returns null if it gives up.
 */
function findCycle(ids: string[], allowed: (g: string, r: string) => boolean, rng: Rng): Pair[] | null {
  const order = shuffle(ids, rng);
  const start = order[0];
  const path = [start];
  const used = new Set([start]);
  let steps = 0;

  const extend = (): boolean => {
    if (++steps > CYCLE_STEP_BUDGET) return false;
    const last = path[path.length - 1];
    if (path.length === ids.length) return allowed(last, start);
    for (const next of shuffle(order, rng)) {
      if (used.has(next) || !allowed(last, next)) continue;
      path.push(next);
      used.add(next);
      if (extend()) return true;
      path.pop();
      used.delete(next);
      if (steps > CYCLE_STEP_BUDGET) return false;
    }
    return false;
  };

  if (!extend()) return null;
  return path.map((giver, i) => ({ giver, receiver: path[(i + 1) % path.length] }));
}

/**
 * Exhaustive fallback: randomised bipartite matching (Kuhn's algorithm).
 * Polynomial time, and returns null only when no valid draw exists at all.
 */
function findMatching(ids: string[], allowed: (g: string, r: string) => boolean, rng: Rng): Pair[] | null {
  const receiverOf = new Map<string, string>();
  const giverOf = new Map<string, string>();
  const options = new Map(ids.map((g) => [g, shuffle(ids.filter((r) => allowed(g, r)), rng)]));

  const tryAssign = (giver: string, seen: Set<string>): boolean => {
    for (const r of options.get(giver) ?? []) {
      if (seen.has(r)) continue;
      seen.add(r);
      const current = giverOf.get(r);
      if (current === undefined || tryAssign(current, seen)) {
        giverOf.set(r, giver);
        receiverOf.set(giver, r);
        return true;
      }
    }
    return false;
  };

  for (const giver of shuffle(ids, rng)) {
    if (!tryAssign(giver, new Set())) return null;
  }
  return ids.map((giver) => ({ giver, receiver: receiverOf.get(giver)! }));
}

export function drawNames(
  inputIds: readonly string[],
  exclusions: readonly Exclusion[] = [],
  rng: Rng = Math.random,
  priorMatches: readonly Exclusion[] = [],
): Pair[] {
  const ids = [...new Set(inputIds)];
  if (ids.length < MIN_PEOPLE) {
    throw new DrawError("too_few", `You need at least ${MIN_PEOPLE} people to draw names.`);
  }
  const allowed = buildAllowed(exclusions, priorMatches);

  const cantGive = ids.filter((g) => !ids.some((r) => allowed(g, r)));
  const cantReceive = ids.filter((r) => !ids.some((g) => allowed(g, r)));
  const stuck = [...new Set([...cantGive, ...cantReceive])];
  if (stuck.length > 0) {
    if (priorMatches.length) throw new DrawError("impossible", "The previous-match rule and current restrictions leave no valid draw. Change the rules and try again.");
    throw new DrawError("no_options", "Someone is excluded from everyone else.", stuck);
  }

  const result = findCycle(ids, allowed, rng) ?? findMatching(ids, allowed, rng);
  if (!result) {
    throw new DrawError(
      "impossible",
      priorMatches.length ? "The previous-match rule and current restrictions leave no valid draw. Change the rules and try again." : "These exclusions leave no way to give everyone a match. Remove one and try again.",
    );
  }
  return shuffle(result, rng);
}

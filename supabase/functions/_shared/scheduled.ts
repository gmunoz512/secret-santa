// Runs every due scheduled draw. Pure (the RPC caller is injected) so the same
// code runs in the edge function and in the Node tests.
import { DrawError, drawNames, type Exclusion } from "./draw.ts";

export type Rpc = (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;

export type ScheduledResult = { drawn: string[]; failed: { id: string; reason: string }[] };

export function drawErrorMessage(e: DrawError, nameOf: Map<string, string>): string {
  if (e.code === "no_options") {
    const names = e.people.map((id) => nameOf.get(id) ?? "Someone").join(" and ");
    return `${names} can't be matched with anyone because of the exclusions. Remove one of their exclusions and try again.`;
  }
  return e.message;
}

export async function runDueDraws(rpc: Rpc, random: () => number = Math.random): Promise<ScheduledResult> {
  const result: ScheduledResult = { drawn: [], failed: [] };
  const due = await rpc("due_draws");
  if (due.error) throw new Error(due.error.message);
  for (const id of (due.data as string[]) ?? []) {
    const inputs = await rpc("draw_inputs_by_id", { p_exchange: id });
    if (inputs.error) {
      result.failed.push({ id, reason: inputs.error.message });
      continue;
    }
    const { people, exclusions, prior_matches } = inputs.data as { people: { id: string; name: string }[]; exclusions: Exclusion[]; prior_matches?: Exclusion[] };
    const nameOf = new Map(people.map((p) => [p.id, p.name]));
    let pairs;
    try {
      pairs = drawNames(people.map((p) => p.id), exclusions, random, prior_matches ?? []);
    } catch (e) {
      if (!(e instanceof DrawError)) throw e;
      const reason = `The scheduled draw couldn't run: ${drawErrorMessage(e, nameOf)}`;
      await rpc("set_draw_error", { p_exchange: id, p_message: reason });
      result.failed.push({ id, reason });
      continue;
    }
    const saved = await rpc("save_draw_by_id", { p_exchange: id, p_pairs: pairs });
    if (saved.error) result.failed.push({ id, reason: saved.error.message });
    else result.drawn.push(id);
  }
  return result;
}

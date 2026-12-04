/** Coordinate reads for one running app only; never persist private response data.
 * An explicit post-mutation read must start after the mutation, not join an
 * earlier request that could contain stale values.
 */
type Mode = "join" | "force";
type Entry<T> = { scope: symbol; pending?: Promise<T>; last?: { value: T; at: number } };

export function createExchangeReader<T>(fetchView: (token: string, previous?: T) => Promise<T>, now = Date.now) {
  const entries = new Map<string, Entry<T>>();
  let generation = 0;
  const read = (token: string, mode: Mode = "join", maxAge = 0): Promise<T> => {
    const previous = entries.get(token);
    if (mode !== "force") {
      if (previous?.pending) return previous.pending;
      if (maxAge > 0 && previous?.last && now() - previous.last.at < maxAge) {
        return Promise.resolve(previous.last.value);
      }
    }
    const requestGeneration = generation;
    const entry: Entry<T> = { scope: previous?.scope ?? Symbol() };
    entries.set(token, entry);
    // If a post-mutation read supersedes this read, callers of the earlier
    // request follow the newer result rather than displaying stale data.
    const current = (): Entry<T> => {
      const latest = entries.get(token);
      if (generation !== requestGeneration || !latest || latest.scope !== entry.scope) throw new Error("Exchange access changed.");
      return latest;
    };
    const pending = Promise.resolve().then(() => fetchView(token, previous?.last?.value)).then(
      value => {
        const latest = current();
        if (latest !== entry) {
          if (latest.pending) return latest.pending;
          if (latest.last) return latest.last.value;
          throw new Error("Exchange access changed.");
        }
        entry.last = { value, at: now() };
        entry.pending = undefined;
        return value;
      },
      error => {
        const latest = current();
        if (latest !== entry) {
          if (latest.pending) return latest.pending;
          if (latest.last) return latest.last.value;
          throw new Error("Exchange access changed.");
        }
        entry.pending = undefined;
        throw error;
      },
    );
    entry.pending = pending;
    return pending;
  };
  return {
    read,
    // Clear on an identity change; discard responses from an earlier identity.
    clear: () => { generation++; entries.clear(); },
    retain: (tokens: ReadonlySet<string>) => {
      for (const token of entries.keys()) if (!tokens.has(token)) entries.delete(token);
    },
  };
}

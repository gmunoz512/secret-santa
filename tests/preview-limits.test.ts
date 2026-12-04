import { describe, expect, it } from "vitest";
import { beforeDeadline, readBoundedText } from "../supabase/functions/_shared/preview";

const encode = (value: string) => new TextEncoder().encode(value);
const openSignal = () => new AbortController().signal;
function chunks(...values: string[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const value of values) controller.enqueue(encode(value));
      controller.close();
    },
  });
}

describe("link preview resource limits", () => {
  it("copies only the allowed bytes of an oversized HTML chunk", async () => {
    expect(await readBoundedText(chunks("abc", "defghijkl"), 5, openSignal())).toBe("abcde");
  });

  it("accepts an exactly sized request and rejects a truncated JSON prefix", async () => {
    expect(await readBoundedText(chunks("abcd", "ef"), 6, openSignal(), true)).toBe("abcdef");
    await expect(readBoundedText(chunks("abcdef", "x"), 6, openSignal(), true)).rejects.toThrow("Body too large");
    await expect(readBoundedText(chunks("abcdefg"), 6, openSignal(), true)).rejects.toThrow("Body too large");
  });

  it("counts UTF-8 bytes rather than characters", async () => {
    expect(await readBoundedText(chunks("éé"), 4, openSignal(), true)).toBe("éé");
    await expect(readBoundedText(chunks("éé"), 3, openSignal(), true)).rejects.toThrow("Body too large");
  });

  it("cancels the unread response after reaching its cap", async () => {
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) { controller.enqueue(encode("abcdefgh")); },
      cancel() { cancelled = true; },
    });
    expect(await readBoundedText(stream, 3, openSignal())).toBe("abc");
    expect(cancelled).toBe(true);
    expect(stream.locked).toBe(false);
  });

  it("aborts a stalled body even when the source never produces data", async () => {
    const controller = new AbortController();
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({ cancel() { cancelled = true; } });
    const read = readBoundedText(stream, 12, controller.signal);
    controller.abort(new Error("Deadline"));
    await expect(read).rejects.toThrow("Deadline");
    expect(cancelled).toBe(true);
  });

  it("rejects a stalled DNS-like promise when the overall deadline expires", async () => {
    const controller = new AbortController();
    const result = beforeDeadline(new Promise<string>(() => {}), controller.signal);
    controller.abort(new Error("Deadline"));
    await expect(result).rejects.toThrow("Deadline");
    await expect(beforeDeadline(Promise.resolve("late"), controller.signal)).rejects.toThrow("Deadline");
    await expect(beforeDeadline(Promise.resolve("ok"), openSignal())).resolves.toBe("ok");
  });
});

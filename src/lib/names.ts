// Participant names: the same rules the server enforces in rename_person /
// add_person, checked early so the inline editor can say what's wrong
// without a round trip. The server stays the authority.
export const NAME_MAX = 60;

/** Trim and collapse inner whitespace. */
export const cleanName = (raw: string) => raw.replace(/\s+/g, " ").trim();

/** Why this rename can't be saved, or null if it can. `others` excludes the person being renamed. */
export function nameProblem(raw: string, others: { id: string; name: string }[], selfId: string): string | null {
  const name = cleanName(raw);
  if (!name) return "Type a name.";
  if (name.length > NAME_MAX) return `Names can be up to ${NAME_MAX} characters.`;
  const taken = others.find((o) => o.id !== selfId && cleanName(o.name).toLowerCase() === name.toLowerCase());
  if (taken) return `Someone called ${taken.name} is already in. Add a last initial so people can tell you apart.`;
  return null;
}

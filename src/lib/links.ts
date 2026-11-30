// Turns whatever someone pastes (a full invite, private or personal link, or a
// bare invite code) into the in-app route it should open. No accounts: links
// are how you get back into an exchange on a new device.
export function routeForPastedLink(raw: string): string | null {
  const v = raw.trim();
  const person = v.match(/\/p\/([A-Za-z0-9_-]{16,64})/);
  if (person) return `/p/${person[1]}`;
  const claim = v.match(/\/claim\/([a-z0-9]{4,16})/i);
  if (claim) return `/claim/${claim[1].toLowerCase()}`;
  const join = v.match(/\/join\/([a-z0-9]{4,16})/i) ?? v.match(/^([a-z0-9]{8})$/i);
  if (join) return `/join/${join[1].toLowerCase()}`;
  return null;
}

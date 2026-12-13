import { describe, expect, it } from "vitest";
import { CONFIRMATION_ROSTERS, partitionInviteRoster, partitionParticipants, sortNoWishlistFirst } from "../src/lib/confirmationRosters";

describe("shared confirmation roster rules", () => {
  it("partitions confirmed, pending and sitting-out members in server order", () => {
    const people = [
      { id: "one", takes_part: true, pending: true },
      { id: "two", takes_part: false, pending: false },
      { id: "three", takes_part: true, pending: false },
      { id: "four", takes_part: true },
      { id: "five", takes_part: false, pending: true },
      { id: "six", takes_part: true, pending: true },
    ];
    const result = partitionParticipants(people);
    expect(result.santa).toEqual([people[2], people[3]]);
    expect(result.naughty).toEqual([people[0], people[5]]);
    expect(result.sittingOut).toEqual([people[1], people[4]]);
    expect(result.santa.length + result.naughty.length + result.sittingOut.length).toBe(people.length);
  });

  it("does not infer public invite confirmation from names or reorder participants", () => {
    const roster = [{name: "Same name", confirmed: true}, {name: "Same name", confirmed: false}, {name: "Third", confirmed: true}];
    expect(partitionInviteRoster(roster)).toEqual({ santa: [roster[0], roster[2]], naughty: [roster[1]] });
  });

  it("puts empty wishlists first, stable within each group", () => {
    const people = [
      { id: "a", wish_count: 2 }, { id: "b", wish_count: 0 }, { id: "c", wish_count: 5 },
      { id: "d", wish_count: 0 }, { id: "e", wish_count: 1 },
    ];
    expect(sortNoWishlistFirst(people).map(p => p.id)).toEqual(["b", "d", "a", "c", "e"]);
    expect(sortNoWishlistFirst([])).toEqual([]);
  });

  it("handles empty exchanges and preserves approved artwork and labels", () => {
    expect(partitionParticipants([])).toEqual({ santa: [], naughty: [], sittingOut: [] });
    expect(partitionInviteRoster([])).toEqual({ santa: [], naughty: [] });
    expect(CONFIRMATION_ROSTERS.map(({id, title, art, label}) => ({id, title, art, label}))).toEqual([
      {id: "santa", title: "Santa’s List", art: "roster-santa-latino.svg", label: "confirmed"},
      {id: "naughty", title: "Naughty’s List", art: "roster-coal-sack.svg", label: "unconfirmed"},
    ]);
  });
});

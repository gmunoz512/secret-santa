import { describe,expect,it } from "vitest";
import { matchRevealKey } from "./revealKey";
import type { MyView } from "./types";
const view:Pick<MyView,"exchange"|"giftee">={exchange:{name:"Christmas",status:"drawn",drawn_at:"2026-12-04T20:00:00Z",budget:null,exchange_date:null,message:null,organizer_name:null},giftee:{name:"Recipient",wishlist:[],thread:[]}};
describe("draw-specific reveal",()=>{
 it("keeps a reveal when the recipient renames themselves",()=>expect(matchRevealKey("test",view)).toBe(matchRevealKey("test",{...view,giftee:{...view.giftee!,name:"Renamed"}})));
 it("invalidates a new draw and a different membership",()=>{expect(matchRevealKey("test",view)).not.toBe(matchRevealKey("test",{...view,exchange:{...view.exchange,drawn_at:"2026-12-04T21:00:00Z"}}));expect(matchRevealKey("test",view)).not.toBe(matchRevealKey("other",view));});
 it("never reveals an open exchange",()=>expect(matchRevealKey("test",{...view,exchange:{...view.exchange,status:"open"}})).toBe(""));
});

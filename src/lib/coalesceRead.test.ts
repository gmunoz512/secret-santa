import { describe, expect, it, vi } from "vitest";
import { coalesceRead } from "./coalesceRead";
describe("coalesceRead",()=>{
 it("shares concurrent public reads but does not reuse a settled result",async()=>{
  const read=vi.fn(async()=>({email:true,sms:false}));
  const shared=coalesceRead(read);
  const a=shared();const b=shared();
  expect(a).toBe(b);await expect(a).resolves.toEqual({email:true,sms:false});
  expect(read).toHaveBeenCalledTimes(1);
  await shared();expect(read).toHaveBeenCalledTimes(2);
 });
 it("allows recovery after rejection",async()=>{
  const read=vi.fn<()=>Promise<boolean>>().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(true);
  const shared=coalesceRead(read);
  await expect(shared()).rejects.toThrow("offline");
  await expect(shared()).resolves.toBe(true);
  expect(read).toHaveBeenCalledTimes(2);
 });
});

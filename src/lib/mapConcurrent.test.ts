import { describe, expect, it } from "vitest";
import { mapConcurrent } from "./mapConcurrent";
describe("bounded dashboard reads",()=>{
 it("preserves order while limiting concurrency",async()=>{
  let active=0,peak=0;
  const result=await mapConcurrent([5,4,3,2,1],2,async n=>{
    active++;peak=Math.max(peak,active);
    await new Promise(resolve=>setTimeout(resolve,n));
    active--;return n*2;
  });
  expect(result).toEqual([10,8,6,4,2]);expect(peak).toBe(2);
 });
 it("handles no exchanges",async()=>{expect(await mapConcurrent([],4,async n=>n)).toEqual([]);});
 it("rejects invalid concurrency",async()=>{await expect(mapConcurrent([1],0,async n=>n)).rejects.toThrow("Invalid concurrency limit");});
});

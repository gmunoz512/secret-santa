/** Limit parallel reads, preserving input order. No mutation retries. */
export async function mapConcurrent<T,R>(items:readonly T[], limit:number, fn:(item:T,index:number)=>Promise<R>):Promise<R[]> {
  if (!Number.isInteger(limit)||limit<1) throw new Error("Invalid concurrency limit");
  const result = new Array<R>(items.length);
  let next=0;
  await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{
    while(next<items.length){const i=next++;result[i]=await fn(items[i],i);}
  }));
  return result;
}

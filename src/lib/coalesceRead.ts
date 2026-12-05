/** Share only simultaneous public reads. Never cache errors or private data. */
export function coalesceRead<T>(read: () => Promise<T>): () => Promise<T> {
 let pending: Promise<T> | null = null;
 return () => {
  if (pending) return pending;
  const request = Promise.resolve().then(read).finally(() => {
   if (pending === request) pending = null;
  });
  pending = request;
  return request;
 };
}

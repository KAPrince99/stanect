/**
 * Next.js memoizes identical GET fetch() calls during a server render.
 * Database reads have to see rows written earlier in the same request,
 * including unique-index recovery after a concurrent Petra insert.
 *
 * A unique AbortSignal opts the request out of that memoization.
 * https://nextjs.org/docs/app/api-reference/functions/fetch#memoization
 */
export function supabaseFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  return fetch(input, {
    ...init,
    cache: "no-store",
    signal: init?.signal ?? new AbortController().signal,
  });
}

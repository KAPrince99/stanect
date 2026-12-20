import { afterEach, describe, expect, it, vi } from "vitest";

import { supabaseFetch } from "@/lib/supabase-fetch";

describe("supabaseFetch", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opts Supabase GETs out of Next.js render memoization", async () => {
    const fetchMock = vi.fn(async () => new Response("[]", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await supabaseFetch("https://example.supabase.co/rest/v1/companions", {
      method: "GET",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.cache).toBe("no-store");
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});

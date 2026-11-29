import { describe, expect, it } from "vitest";
import { sessionNav } from "./session-nav";

const s = (party: string, order: number) => ({ party, order, slug: `${party}-${order}` });

describe("sessionNav", () => {
  it("links sessions in play order within their own party only", () => {
    const a0 = s("alpha", 0), a1 = s("alpha", 1), b0 = s("beta", 0);
    const nav = sessionNav([b0, a1, a0]);
    expect(nav.get(a0)).toEqual({ prev: null, next: a1 });
    expect(nav.get(a1)).toEqual({ prev: a0, next: null });
    expect(nav.get(b0)).toEqual({ prev: null, next: null });
  });
});

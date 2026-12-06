import { describe, expect, it } from "vitest";
import { shouldRefresh } from "./threads";

describe("shouldRefresh", () => {
  const now = new Date("2026-12-06T07:00:00Z");
  it("refreshes a token that was never refreshed", () => {
    expect(shouldRefresh(null, now)).toBe(true);
  });
  it("refreshes once a week", () => {
    expect(shouldRefresh("2026-12-01T07:00:00Z", now)).toBe(false);
    expect(shouldRefresh("2026-11-29T07:00:00Z", now)).toBe(true);
  });
});

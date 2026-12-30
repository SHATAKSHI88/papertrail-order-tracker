import { describe, expect, it } from "vitest";
import { TODAY } from "@/lib/config";

describe("TODAY", () => {
  it("is Monday 11 January 2027", () => {
    expect(TODAY).toBe("2027-01-11");
    expect(new Date(`${TODAY}T00:00:00Z`).getUTCDay()).toBe(1);
  });
});

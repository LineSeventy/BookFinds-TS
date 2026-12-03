import { describe, expect, it } from "vitest";
import { cheapestOffer, formatPhpPrice } from "../src/lib/prices";

describe("formatPhpPrice", () => {
  it("formats numeric prices as Philippine pesos", () => {
    expect(formatPhpPrice("1234.5")).toBe("₱1,234.50");
  });
});

describe("cheapestOffer", () => {
  it("returns the store with the lower price", () => {
    expect(cheapestOffer(100, 150)).toBe("NBS-DB");
    expect(cheapestOffer(200, 150)).toBe("FullyBooked-Data");
  });

  it("returns null when prices are equal or a price is missing", () => {
    expect(cheapestOffer(100, 100)).toBeNull();
    expect(cheapestOffer(null, 150)).toBeNull();
    expect(cheapestOffer(100, null)).toBeNull();
  });
});

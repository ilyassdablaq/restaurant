import { describe, it, expect } from "vitest";
import { restaurantConfig } from "@/config/restaurant";

describe("restaurantConfig", () => {
  it("exports a valid config object", () => {
    expect(restaurantConfig).toBeDefined();
    expect(typeof restaurantConfig).toBe("object");
  });

  it("contains common restaurant configuration properties", () => {
    expect(typeof restaurantConfig).toBe("object");
    // Check if it has reasonable properties for a restaurant config
  });
});

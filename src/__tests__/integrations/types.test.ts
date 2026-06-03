import { describe, it, expect } from "vitest";
import type { RestaurantSettings } from "@/integrations/types";

describe("Integration Types", () => {
  describe("RestaurantSettings type", () => {
    it("allows valid restaurant settings object", () => {
      const settings: Partial<RestaurantSettings> = {
        name: "My Restaurant",
        phone: "+49123456789",
        email: "info@example.com",
        street: "Main Street 1",
        city: "Berlin",
      };
      expect(settings).toBeDefined();
      expect(settings.name).toBe("My Restaurant");
    });

    it("has correct property types", () => {
      const settings: Partial<RestaurantSettings> = {
        name: "Restaurant",
        phone: "123",
        email: "test@example.com",
      };
      expect(typeof settings.name).toBe("string");
      expect(typeof settings.phone).toBe("string");
      expect(typeof settings.email).toBe("string");
    });
  });
});

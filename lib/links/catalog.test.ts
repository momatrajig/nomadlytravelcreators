import { describe, expect, it } from "vitest";
import { catalogRow } from "./catalog";

describe("catalog import rows", () => {
  it("keeps the city and country of a supplier hotel", () => {
    const r = catalogRow({ id: 834441, name: "Test Hotel for Connectivity", address: "1 Test St", stars: 4, city: { id: 25162, name: "Paris" }, geolocation: { latitude: 48.85, longitude: 2.35 } }, 73);
    expect(r).toMatchObject({ ebcId: 834441, cityId: 25162, countryId: 73, stars: 4, lat: 48.85 });
  });
  it("skips a hotel with no city, which could never be searched", () => {
    expect(catalogRow({ id: 1, name: "Nowhere", address: null, stars: null, city: null }, 73)).toBeNull();
  });
});

// Opening-hours, address, location-visibility and copyright helpers for
// ContactFooter — kept in a separate module so the component file only exports a
// component.

// An opening-hours value with no digit (e.g. "Geschlossen") is treated as closed.
export const isClosedHours = (time: string): boolean => !/\d/.test(time);

// Split a "PLZ Ort" city string into postal code + locality.
export function splitCity(city: string): { postalCode: string; locality: string } {
  return {
    postalCode: city.split(" ")[0],
    locality: city.split(" ").slice(1).join(" "),
  };
}

export const locationsVisible = (v: string | undefined): boolean => v !== "false";
export const showExtraLocations = (count: number, visible: string | undefined): boolean =>
  count > 0 && locationsVisible(visible);

// Use the custom copyright if set, otherwise generate one.
export function footerCopyright(custom: string | undefined, year: number, name: string, rights: string): string {
  return custom || `© ${year} ${name}. ${rights}`;
}

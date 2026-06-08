// Stat selection + styling helpers for StatCards — kept in a separate module so
// the component file only exports a component.

export type Stat = { value: string; label: string };

// Drop stats whose value is blank/whitespace.
export const buildStats = (values: Stat[]): Stat[] => values.filter((st) => st.value.trim() !== "");

// shape falls back to "none", colour to the accent colour.
export const statShapeOrDefault = (shape?: string): string => shape || "none";
export const statColorOrAccent = (color: string | undefined, accent: string): string => color || accent;

// The "none" shape uses the raw colour for text; every other shape uses white.
export const statCardTextColor = (shape: string, color: string): string => (shape === "none" ? color : "#fff");

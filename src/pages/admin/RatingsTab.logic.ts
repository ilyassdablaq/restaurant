// Aggregation + published-state helpers for RatingsTab — kept in a separate
// module so the page file only exports a component.

// Arithmetic mean of a numeric field across ratings, formatted to one decimal.
// Returns "—" for an empty list.
export function avg<T>(ratings: T[], key: keyof T): string {
  if (!ratings.length) return "—";
  const sum = ratings.reduce((s, r) => s + (r[key] as number), 0);
  return (sum / ratings.length).toFixed(1);
}

// Toggle an id within a published-ids set without mutating the original.
export function togglePublishedSet(current: Set<number>, id: number): Set<number> {
  const next = new Set(current);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

// Parse the persisted publishedRatingIds JSON value into a Set, falling back to
// an empty set on missing or invalid input.
export function parsePublishedIds(raw: string | null | undefined): Set<number> {
  try {
    const ids = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(ids) ? ids : []);
  } catch {
    return new Set();
  }
}

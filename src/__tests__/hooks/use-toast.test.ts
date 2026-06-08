import { describe, it, expect } from "vitest";
import { reducer } from "@/hooks/use-toast";

// `reducer` is the pure, exported core of the toast store. TOAST_LIMIT is 1, so
// the list is always capped at a single toast (slice(0, 1)).

type State = Parameters<typeof reducer>[0];

const makeToast = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  open: true,
  ...overrides,
});

describe("toast reducer — ADD_TOAST", () => {
  it("adds a toast to an empty state", () => {
    const next = reducer({ toasts: [] }, { type: "ADD_TOAST", toast: makeToast("1") });
    expect(next.toasts).toHaveLength(1);
    expect(next.toasts[0].id).toBe("1");
  });

  it("caps the list at the TOAST_LIMIT of 1, keeping the newest", () => {
    const start: State = { toasts: [makeToast("1")] };
    const next = reducer(start, { type: "ADD_TOAST", toast: makeToast("2") });
    expect(next.toasts).toHaveLength(1);
    expect(next.toasts[0].id).toBe("2");
  });

  it("does not mutate the previous state", () => {
    const start: State = { toasts: [] };
    reducer(start, { type: "ADD_TOAST", toast: makeToast("1") });
    expect(start.toasts).toHaveLength(0);
  });
});

describe("toast reducer — UPDATE_TOAST", () => {
  it("merges new props into the matching toast", () => {
    const start: State = { toasts: [makeToast("1", { title: "old" })] };
    const next = reducer(start, { type: "UPDATE_TOAST", toast: { id: "1", title: "new" } });
    expect(next.toasts[0].title).toBe("new");
  });

  it("leaves non-matching toasts untouched", () => {
    const start: State = { toasts: [makeToast("1", { title: "keep" })] };
    const next = reducer(start, { type: "UPDATE_TOAST", toast: { id: "999", title: "x" } });
    expect(next.toasts[0].title).toBe("keep");
  });
});

describe("toast reducer — DISMISS_TOAST", () => {
  it("sets open to false for the targeted toast", () => {
    const start: State = { toasts: [makeToast("1")] };
    const next = reducer(start, { type: "DISMISS_TOAST", toastId: "1" });
    expect(next.toasts[0].open).toBe(false);
  });

  it("closes all toasts when no id is provided", () => {
    const start: State = { toasts: [makeToast("1"), makeToast("2")] };
    const next = reducer(start, { type: "DISMISS_TOAST" });
    expect(next.toasts.every((t) => t.open === false)).toBe(true);
  });
});

describe("toast reducer — REMOVE_TOAST", () => {
  it("removes the toast with the matching id", () => {
    const start: State = { toasts: [makeToast("1"), makeToast("2")] };
    const next = reducer(start, { type: "REMOVE_TOAST", toastId: "1" });
    expect(next.toasts.map((t) => t.id)).toEqual(["2"]);
  });

  it("clears every toast when id is undefined", () => {
    const start: State = { toasts: [makeToast("1"), makeToast("2")] };
    const next = reducer(start, { type: "REMOVE_TOAST", toastId: undefined });
    expect(next.toasts).toHaveLength(0);
  });
});

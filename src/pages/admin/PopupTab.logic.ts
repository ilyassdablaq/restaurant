// Pure validation logic for PopupTab — kept in a separate module so it can be
// unit-tested without pulling in the Supabase-backed component.

// A pop-up with popupVisible=true but no title and no message renders as an
// empty card on the public site (just the icon badge and close button) — this
// blocks turning the toggle on until there is at least some content to show.
export function shouldBlockEnable(title: string, message: string): boolean {
  return !title.trim() && !message.trim();
}

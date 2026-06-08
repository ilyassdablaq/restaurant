// Domain/token/about helpers for SettingsTab — kept in a separate module so the
// page file only exports a component.

export const ABOUT_KEYS = ["eyebrow","title","description","quote","body","feature1_title","feature1_desc","feature2_title","feature2_desc","feature3_title","feature3_desc"] as const;

export function emptyAboutLang() {
  return { eyebrow:"", title:"", description:"", quote:"", body:"", feature1_title:"", feature1_desc:"", feature2_title:"", feature2_desc:"", feature3_title:"", feature3_desc:"" };
}

export function generateTxtToken(): string {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return Array.from(arr).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function normalizeDomain(raw: string): string {
  return raw.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
}

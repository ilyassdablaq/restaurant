/**
 * Erstellt das Rest-OS Production Dashboard in Sentry automatisch.
 *
 * Verwendung:
 *   SENTRY_AUTH_TOKEN=<token> SENTRY_ORG=<org-slug> node scripts/create-sentry-dashboard.mjs
 *
 * Token erstellen: sentry.io → Settings → Auth Tokens → Create New Token
 *   Benötigte Scopes: org:read, project:read, dashboards:write
 *
 * Org-Slug findest du in der URL: sentry.io/organizations/<org-slug>/
 */

const TOKEN = process.env.SENTRY_AUTH_TOKEN;
const ORG   = process.env.SENTRY_ORG;

if (!TOKEN || !ORG) {
  console.error("❌  Fehlende Umgebungsvariablen:");
  if (!TOKEN) console.error("   SENTRY_AUTH_TOKEN fehlt");
  if (!ORG)   console.error("   SENTRY_ORG fehlt");
  console.error("\nBeispiel:");
  console.error("   SENTRY_AUTH_TOKEN=sntrys_xxx SENTRY_ORG=meine-org node scripts/create-sentry-dashboard.mjs");
  process.exit(1);
}

const dashboard = {
  title: "Rest-OS Production",
  widgets: [
    {
      title: "Fehler heute",
      displayType: "big_number",
      interval: "1d",
      queries: [{ name: "", conditions: "is:unresolved", fields: ["count()"], aggregates: ["count()"], columns: [], orderby: "-count()" }],
      widgetType: "error-events",
      layout: { x: 0, y: 0, w: 2, h: 1, minH: 1 },
    },
    {
      title: "Betroffene Nutzer",
      displayType: "big_number",
      interval: "1d",
      queries: [{ name: "", conditions: "is:unresolved", fields: ["count_unique(user)"], aggregates: ["count_unique(user)"], columns: [], orderby: "-count_unique(user)" }],
      widgetType: "error-events",
      layout: { x: 2, y: 0, w: 2, h: 1, minH: 1 },
    },
    {
      title: "Fehler letzte 7 Tage",
      displayType: "line",
      interval: "1d",
      queries: [{ name: "Fehler", conditions: "is:unresolved", fields: ["count()"], aggregates: ["count()"], columns: [], orderby: "-count()" }],
      widgetType: "error-events",
      layout: { x: 0, y: 1, w: 4, h: 2, minH: 2 },
    },
    {
      title: "Top 10 Fehler",
      displayType: "table",
      interval: "1d",
      queries: [{ name: "", conditions: "is:unresolved", fields: ["title", "count()", "count_unique(user)"], aggregates: ["count()", "count_unique(user)"], columns: ["title"], orderby: "-count()" }],
      widgetType: "error-events",
      limit: 10,
      layout: { x: 0, y: 3, w: 4, h: 3, minH: 2 },
    },
    {
      title: "Fehler nach Browser",
      displayType: "bar",
      interval: "1d",
      queries: [{ name: "", conditions: "is:unresolved", fields: ["browser.name", "count()"], aggregates: ["count()"], columns: ["browser.name"], orderby: "-count()" }],
      widgetType: "error-events",
      layout: { x: 0, y: 6, w: 2, h: 2, minH: 2 },
    },
    {
      title: "Fehler nach URL",
      displayType: "table",
      interval: "1d",
      queries: [{ name: "", conditions: "is:unresolved", fields: ["url", "count()"], aggregates: ["count()"], columns: ["url"], orderby: "-count()" }],
      widgetType: "error-events",
      limit: 10,
      layout: { x: 2, y: 6, w: 2, h: 2, minH: 2 },
    },
  ],
};

const url = `https://sentry.io/api/0/organizations/${ORG}/dashboards/`;

console.log(`\n🚀 Erstelle Dashboard "${dashboard.title}" für Organisation "${ORG}"…\n`);

const res = await fetch(url, {
  method: "POST",
  headers: {
    "Authorization": `Bearer ${TOKEN}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify(dashboard),
});

const data = await res.json();

if (!res.ok) {
  console.error("❌  Sentry API Fehler:", res.status, res.statusText);
  console.error(JSON.stringify(data, null, 2));
  process.exit(1);
}

console.log("✅  Dashboard erstellt!");
console.log(`🔗  URL: https://sentry.io/organizations/${ORG}/dashboards/${data.id}/`);

# Restaurant

Moderne Restaurant-Website fuer Restaurant, gebaut mit React, Vite, TypeScript und Tailwind CSS.

## Features

- Moderne, responsive Landingpage (Mobile First)
- Bereiche: Hero, Ueber uns, Speisekarte, Galerie, Karriere, Reservierung, Kontakt
- Statische Karriere-Sektion mit mailto-Bewerbungen
- Reservierungsformular mit Supabase-Anbindung
- Admin Dashboard fuer Reservierungen ohne Supabase-Login
- Klare UI fuer Erfolg/Fehler beim Senden von Reservierungen

## Tech Stack

- React 18
- Vite 5
- TypeScript
- Tailwind CSS
- Framer Motion
- Supabase (PostgreSQL + API)

## Lokales Setup

### 1) Projekt klonen

```bash
git clone https://github.com/ilyassdablaq/restaurant.git
cd restaurant
```

### 2) Abhaengigkeiten installieren

```bash
npm install
```

### 3) Umgebungsvariablen anlegen

Vorlagen sind in `.env.example` (Produktion) und `.env.local.example` (lokal) hinterlegt. Eine `.env` Datei im Projektroot erstellen:

```dotenv
VITE_SUPABASE_URL="https://<dein-projekt>.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<aus Supabase Dashboard>"
VITE_SUPABASE_ANON_KEY="<aus Supabase Dashboard>"
# Optional, nur in Produktion gesetzt:
VITE_SENTRY_DSN=""
VITE_SITE_URL="https://deine-domain.de"
```

Stripe- und PayPal-Schlüssel werden nur in Edge Functions / Server-Umgebung benötigt — niemals als `VITE_*` einbinden, da diese im Browser-Bundle landen.

### 4) Development Server starten

```bash
npm run dev
```

## Verfuegbare Scripts

- `npm run dev` - Startet Vite im Dev-Modus
- `npm run build` - Erstellt Production-Build
- `npm run preview` - Preview des Production-Builds
- `npm run lint` - ESLint ausfuehren (Build bricht bei `any`-Verwendung)
- `npm run test` - Vitest einmalig ausfuehren
- `npm run test:watch` - Vitest im Watch-Modus
- `npm run test:coverage` - Vitest mit Coverage-Report (40%/75% Gate)
- `npm run test:e2e` - Playwright End-to-End-Tests
- `npm run gen:types` - Supabase `Database` Type aus Live-Schema regenerieren
- `npm run gen:types:check` - Pruefen ob committed Types vom Live-Schema abweichen

## Supabase Setup

Das vollstaendige Schema (Tabellen, Indexe, RLS-Policies, Storage-Bucket, Migrationen) liegt in [supabase-setup.sql](./supabase-setup.sql). Einmalig im Supabase SQL-Editor ausfuehren — die Datei ist idempotent und kann bei Schema-Updates erneut ausgefuehrt werden.

### Database-Types regenerieren

Nach jeder Schema-Aenderung den TypeScript-Type aus der Live-DB neu ziehen:

```bash
# Einmalig: Personal Access Token holen unter
#   https://supabase.com/dashboard/account/tokens
# und in der Shell setzen:
export SUPABASE_ACCESS_TOKEN="sbp_..."     # bash / WSL
$env:SUPABASE_ACCESS_TOKEN = "sbp_..."     # PowerShell

# Regenerate:
npm run gen:types
```

Das ueberschreibt nur [src/integrations/types.generated.ts](./src/integrations/types.generated.ts). Custom-Aliases und Re-Exports leben in [src/integrations/types.ts](./src/integrations/types.ts) und sind hand-maintained.

`npm run gen:types:check` macht das Gleiche, schreibt aber nichts und meldet stattdessen einen Schema-Drift (committed Types vs. Live-DB) — passend fuer CI-Checks.

### Sicherheitsmodell (kurz)

- **Tenant-Isolation**: Authentifizierte Nutzer sehen/aendern nur Datensaetze, deren `restaurant_id` zu einem Restaurant mit `owner_user_id = auth.uid()` gehoert — durchgesetzt per Row Level Security in jeder Tabelle.
- **Anonymer Zugriff**: nur Lese-Zugriff auf oeffentliche Daten (Restaurants, Speisekarte, Bewertungen, Bilder). Schreibend duerfen `anon`-Nutzer ausschliesslich neue Reservierungen und Bewertungen einreichen — nie Bestehendes lesen oder aendern.
- **Reservierungen** sind fuer `anon` nicht lesbar; nur der Restaurant-Owner sieht sie im Admin-Dashboard.
- **Super-Admin** = Eintrag in `super_admins.user_id`; gibt schreibenden Zugriff auf alle Restaurants ueber die `super-admin-api` Edge Function (mit Service-Role im Backend, nie im Browser).
- **Admin-Audit-Log**: `admin_audit_log` ist append-only (kein update/delete RLS-Policy); jede Mutation wird mit `user_id`, `restaurant_id`, `action`, `entity` und optionalem `meta` JSON protokolliert.
- **Rate Limiting**: oeffentliche Reservierungen und Restaurant-Registrierungen laufen ueber die `reserve` / `register-restaurant` Edge Functions, die in `reservation_rate_log` mitzaehlen (Service-Role-only, anon sieht die Tabelle nicht).

## Admin Dashboard

- Route: `/admin`
- Login per Supabase Auth (E-Mail + Passwort). Es gibt KEIN gemeinsames Frontend-Passwort.
- Neue Restaurants werden vom Super-Admin via `/super-admin` angelegt; der Restaurant-Owner erhaelt eine Supabase-Invite-Mail und setzt beim ersten Login sein Passwort.
- Das Dashboard zeigt nur Daten des Restaurants, fuer das der eingeloggte Nutzer als Owner eingetragen ist (RLS).

## Deployment Hinweis

Auf Vercel / Coolify / etc. die `VITE_...` Variablen als Environment Variables setzen. Stripe/PayPal/Lexoffice-Keys gehen in die Supabase-Edge-Function-Secrets, NICHT als `VITE_*` (sonst liegen sie im Browser-Bundle).

Die mitgelieferte [nginx.conf](./nginx.conf) setzt Content-Security-Policy, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy und Permissions-Policy. In Produktion die CSP-`connect-src` Liste auf die tatsaechlichen Domains (Supabase, Sentry) zuschneiden.

## SEO & Structured Data

Die Website beinhaltet vollstaendiges Schema.org-Markup (JSON-LD), das bei jedem Seitenaufruf dynamisch in den `<head>` injiziert wird:

| Schema-Typ | Funktion | Inhalt |
|---|---|---|
| `Restaurant` | `restaurantJsonLd()` | Name, Adresse, Telefon, Oeffnungszeiten, Kueche, Preisklasse |
| `Organization` | `organizationJsonLd()` | Logo, Kontakt, Social-Links (sameAs) |
| `Menu` | `menuJsonLd()` | Speisekategorien & Einzelgerichte mit Preisen |
| `WebSite` | `websiteJsonLd()` | SearchAction fuer Google Sitelinks-Suchbox |
| `BreadcrumbList` | `breadcrumbJsonLd()` | Navigation-Pfad fuer Rich Results |

Das OG-Image (`public/og-image.svg`) wird als Fallback fuer alle Social-Media-Previews genutzt. Fuer maximale Kompatibilitaet auf Facebook/WhatsApp sollte es in der Produktion durch eine 1200x630 JPEG-Datei ersetzt werden (z.B. mit `sharp` oder Figma-Export):

```bash
npx sharp-cli input=public/og-image.svg output=public/og-image.jpg width=1200 height=630
```

## Backlink-Strategie

Hochwertige Backlinks sind einer der wichtigsten Rankingfaktoren fuer lokale Restaurants. Folgende Massnahmen werden empfohlen (Prioritaet absteigend):

### 1. Lokale Branchenverzeichnisse (kostenlos, hohe Autoritaet)

Eintrag anlegen und auf die Website verlinken:

- **Google Business Profile** – `business.google.com` (Pflicht, beeinflusst Maps-Ranking direkt)
- **TripAdvisor** – Restaurantprofil mit Website-Link
- **Yelp** – `yelp.de` Profil vollstaendig ausfuellen
- **TheFork / LaFourchette** – Reservierungsplattform mit Profil
- **OpenTable** – Groesste Restaurant-Buchungsplattform
- **Gelbe Seiten / Das Oertliche** – Lokale DE-Verzeichnisse
- **Branchenbuch.de / Cylex.de** – Weitere regionale Verzeichnisse

### 2. Lokale Presse & Stadtportale

- Pressemitteilung bei Eroeffnung / Jubilaeum / neuer Speisekarte an lokale Zeitung schicken
- Anfrage bei lokalen Food-Bloggern fuer ein Testessen/Review mit Website-Link
- Eintrag auf Stadtportal (z.B. `gelsenkirchen.de`, `lokalkompass.de`)

### 3. Partnerschaften & Co-Marketing

- Verlinkung durch Lieferanten (Weingut, Metzgerei, Getraenkehaendler)
- Hotels in der Naehe: Empfehlung mit Link auf deren Website ("Gastronomie-Tipps")
- Veranstaltungsportale: Wenn Events stattfinden, auf `eventbrite.de`, `meetup.com` eintragen

### 4. Content-Marketing (BlogSection)

Die neue **Neuigkeiten & Aktionen**-Sektion (`BlogSection`) schafft regelmaessig frischen Inhalt:

- Saisonale Menues ankuendigen (Sommermenue, Weihnachtsmenue)
- Aktionen dokumentieren (Familiensonntag, Wein-Abende)
- Longtail-Keywords natuerlich einbetten ("Pizza Gelsenkirchen", "Italiener Innenstadt")
- Beitraege in Social Media teilen → Social Signals steigen → indirekte SEO-Wirkung

### 5. Monitoring

Tools zur Backlink-Ueberwachung:

```
Google Search Console → Links-Bericht (kostenlos)
ahrefs.com / semrush.com → tiefere Analyse (kostenpflichtig)
```

Ziel: Mindestens **10–15 hochwertige Backlinks** von DA > 30 in den ersten 6 Monaten aufbauen.

## Lizenz

Dieses Projekt darf nicht benutzt werden ohne Genehmigung vom Author

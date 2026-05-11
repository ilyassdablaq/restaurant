# Self-Hosted Supabase auf Coolify — Setup Guide

## Übersicht

```
Coolify Server
├── Supabase Stack (Docker Compose)   → Port 8000 (API), 3000 (Studio)
└── RestaurantOS Frontend             → Port 80 (via Nginx)
```

---

## Schritt 1: Supabase auf Coolify deployen

### 1.1 Neues Projekt in Coolify anlegen
1. Coolify öffnen → **Projects** → **New Project**
2. Name: `supabase`

### 1.2 Supabase als Docker Compose Service hinzufügen
1. Im Projekt → **New Resource** → **Docker Compose**
2. Repository: `https://github.com/supabase/supabase`
3. Branch: `master`
4. Compose File Path: `docker/docker-compose.yml`
5. Env File Path: `docker/.env`

### 1.3 Pflicht-Umgebungsvariablen in Coolify setzen

In Coolify unter **Environment Variables** folgende Werte eintragen:

```env
# Secrets — stark und zufällig generieren (z.B. openssl rand -base64 32)
POSTGRES_PASSWORD=dein-sicheres-db-passwort
JWT_SECRET=dein-jwt-secret-mindestens-32-zeichen
ANON_KEY=dein-anon-key          # siehe Schritt 1.4
SERVICE_ROLE_KEY=dein-service-key  # siehe Schritt 1.4

# URLs — deine Coolify-Domain für Supabase
SITE_URL=https://supabase.deine-domain.de
API_EXTERNAL_URL=https://supabase.deine-domain.de
SUPABASE_PUBLIC_URL=https://supabase.deine-domain.de

# Studio
STUDIO_DEFAULT_ORGANIZATION=RestaurantOS
STUDIO_DEFAULT_PROJECT=restaurant
DASHBOARD_USERNAME=admin
DASHBOARD_PASSWORD=dein-studio-passwort

# SMTP (optional, für Auth-Emails)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_SENDER_NAME=RestaurantOS
```

### 1.4 JWT Keys generieren

Gehe auf https://supabase.com/docs/guides/self-hosting#api-keys
oder nutze dieses Tool lokal:

```bash
# JWT_SECRET zuerst festlegen, dann Keys generieren
node -e "
const jwt = require('jsonwebtoken');
const secret = 'DEIN_JWT_SECRET_HIER';
const anon = jwt.sign({ role: 'anon' }, secret, { expiresIn: '10y' });
const service = jwt.sign({ role: 'service_role' }, secret, { expiresIn: '10y' });
console.log('ANON_KEY:', anon);
console.log('SERVICE_ROLE_KEY:', service);
"
```

### 1.5 Domain für Supabase konfigurieren
1. In Coolify: **Domains** → `supabase.deine-domain.de` hinzufügen
2. SSL automatisch via Let's Encrypt
3. Ports weiterleiten: `8000` (Kong API Gateway)

---

## Schritt 2: Datenbank einrichten

### 2.1 Supabase Studio öffnen
→ `https://supabase.deine-domain.de` (oder Port 3000)
→ Login mit `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD`

### 2.2 SQL Setup ausführen
1. Studio → **SQL Editor** → **New Query**
2. Inhalt von `supabase-setup.sql` einfügen und ausführen
3. Danach deine User-UUID eintragen (Authentication → Users)

### 2.3 Storage Bucket prüfen
Studio → **Storage** → Bucket `media` sollte bereits existieren (aus SQL)
Falls nicht: **New Bucket** → Name: `media` → Public: ✅

---

## Schritt 3: Frontend auf Coolify deployen

### 3.1 Neues Projekt anlegen
1. Coolify → **Projects** → **New Project**
2. Name: `restaurantos-frontend`

### 3.2 Service aus GitHub hinzufügen
1. **New Resource** → **GitHub** → dein Repository wählen
2. Branch: `main`
3. Build Pack: **Dockerfile** (Coolify erkennt das `Dockerfile` automatisch)

### 3.3 Umgebungsvariablen setzen

```env
VITE_SUPABASE_URL=https://supabase.deine-domain.de
VITE_SUPABASE_ANON_KEY=dein-anon-key-aus-schritt-1.4
VITE_ADMIN_DASHBOARD_PASSWORD=dein-admin-passwort
```

> ⚠️ Diese werden als **Build Args** übergeben (das Dockerfile liest sie zur Build-Zeit).
> In Coolify unter **Environment Variables** → Typ: **Build Variable** auswählen.

### 3.4 Domain konfigurieren
1. **Domains** → `deine-domain.de` hinzufügen
2. SSL via Let's Encrypt
3. Port: `80`

### 3.5 Deployen
→ **Deploy** klicken — Coolify baut das Docker Image und startet den Container.

---

## Schritt 4: CORS in Supabase konfigurieren

Damit das Frontend mit der selbst-gehosteten Supabase kommunizieren darf:

1. Studio → **Settings** → **API**
2. Unter **Allowed Origins** eintragen:
   ```
   https://deine-domain.de
   ```

---

## Zusammenfassung der URLs

| Service | URL |
|---------|-----|
| Frontend | `https://deine-domain.de` |
| Supabase API | `https://supabase.deine-domain.de` |
| Supabase Studio | `https://supabase.deine-domain.de` (Port 3000) |

---

## Checkliste vor dem ersten Start

- [ ] `JWT_SECRET` generiert (min. 32 Zeichen)
- [ ] `ANON_KEY` und `SERVICE_ROLE_KEY` generiert
- [ ] `POSTGRES_PASSWORD` gesetzt
- [ ] `supabase-setup.sql` ausgeführt
- [ ] Storage Bucket `media` existiert und ist public
- [ ] `VITE_SUPABASE_URL` zeigt auf self-hosted URL
- [ ] `VITE_SUPABASE_ANON_KEY` ist der generierte ANON_KEY
- [ ] CORS-Origin im Supabase Studio eingetragen
- [ ] Erste Restaurant-Zeile mit korrekter `owner_user_id` in DB

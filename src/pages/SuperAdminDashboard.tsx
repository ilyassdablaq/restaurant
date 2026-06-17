import { useState, useEffect, FormEvent } from "react";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import type { Tables } from "@/integrations/types";
import { Plus, Trash2, Globe, RefreshCw, Loader2, ExternalLink, Mail, Zap, ArrowUpCircle, BookOpen, CheckCircle, AlertTriangle } from "lucide-react";
import { SupportAdminTab } from "./admin/SupportAdminTab";

type Plan = "free" | "pro";

type Restaurant = {
  id: string;
  slug: string;
  name: string;
  active: boolean;
  plan: Plan | null;
  created_at: string;
  owner_user_id: string | null;
  owner_email?: string | null;
};

// Mirror the live custom_domains row so divergence between this local type
// and the schema is caught by tsc instead of silently corrupting queries.
type CustomDomain = Tables<"custom_domains">;

export default function SuperAdminDashboard() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [superAdminUserId, setSuperAdminUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [domains, setDomains] = useState<CustomDomain[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [newSlug, setNewSlug] = useState("");
  const [newName, setNewName] = useState("");
  const [newOwnerEmail, setNewOwnerEmail] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);

  const [newDomainRestId, setNewDomainRestId] = useState("");
  const [newDomain, setNewDomain] = useState("");
  const [addingDomain, setAddingDomain] = useState(false);

  const [reassignId, setReassignId] = useState<string | null>(null);
  const [reassignEmail, setReassignEmail] = useState("");
  const [reassigning, setReassigning] = useState(false);
  const [reassignError, setReassignError] = useState<string | null>(null);
  const [reassignSuccess, setReassignSuccess] = useState<string | null>(null);

  const [upgradingId, setUpgradingId] = useState<string | null>(null);

  const [lexofficeSyncing, setLexofficeSyncing] = useState(false);
  const [lexofficeResult, setLexofficeResult] = useState<{ synced: number; errors: { id: string; error: string }[]; message?: string } | null>(null);
  const [lexofficeError, setLexofficeError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) { setChecking(false); return; }
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setChecking(false); return; }
      setAuthed(true);
      const uid = data.session.user.id;
      setSuperAdminUserId(uid);
      const { data: saRow } = await supabase
        .from("super_admins")
        .select("user_id")
        .eq("user_id", uid)
        .maybeSingle();
      setIsSuperAdmin(!!saRow);
      setChecking(false);
    });
    supabase.auth.onAuthStateChange((_e, session) => {
      setAuthed(!!session);
      if (!session) setIsSuperAdmin(false);
    });
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoginLoading(true);
    setLoginError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoginLoading(false);
    if (error) { setLoginError(`Fehler: ${error.message}`); return; }
    setAuthed(true);
    window.location.reload();
  };

  const load = async () => {
    if (!supabase) return;
    setIsLoading(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    const [apiRes, { data: doms }] = await Promise.all([
      token
        ? fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/super-admin-api`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ action: "list" }),
          }).then((r) => r.json())
        : Promise.resolve({ restaurants: [] }),
      supabase.from("custom_domains").select("*").order("id"),
    ]);

    setRestaurants(apiRes.restaurants ?? []);
    setDomains(doms ?? []);
    setIsLoading(false);
  };

  useEffect(() => { if (isSuperAdmin) void load(); }, [isSuperAdmin]);

  const createRestaurant = async () => {
    if (!supabase || !newSlug.trim() || !newName.trim()) return;
    setCreating(true);
    setCreateError(null);
    setCreateSuccess(null);

    const slug = newSlug.trim().toLowerCase().replace(/\s+/g, "-");

    // If email provided, use edge function to invite + create atomically
    if (newOwnerEmail.trim()) {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setCreateError("Sitzung abgelaufen. Bitte neu anmelden.");
        setCreating(false);
        return;
      }

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/invite-customer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`,
          },
          body: JSON.stringify({ email: newOwnerEmail.trim(), restaurantName: newName.trim(), slug }),
        }
      );
      const json = await res.json() as { success?: boolean; message?: string; error?: string };
      setCreating(false);
      if (!res.ok || json.error) {
        setCreateError(json.error ?? "Fehler beim Erstellen.");
        return;
      }
      setCreateSuccess(json.message ?? `Restaurant "${newName.trim()}" erstellt.`);
      setNewSlug("");
      setNewName("");
      setNewOwnerEmail("");
      void load();
      return;
    }

    // No email: create as a template owned by the super admin's own account,
    // so it shows up in their own /admin (with the restaurant switcher if
    // they already own others) to fill in photos/menu before showing it to
    // a prospect.
    const { error } = await supabase
      .from("restaurants")
      .insert([{ slug, name: newName.trim(), owner_user_id: superAdminUserId, active: true }]);

    setCreating(false);
    if (error) {
      setCreateError(error.message.includes("unique") ? `Slug "${slug}" existiert bereits.` : error.message);
      return;
    }
    setCreateSuccess(`Restaurant "${newName.trim()}" (${slug}) erfolgreich erstellt.`);
    setNewSlug("");
    setNewName("");
    setNewOwnerEmail("");
    void load();
  };

  const callApi = async (body: Record<string, unknown>): Promise<{ error?: string }> => {
    const { data: sessionData } = await supabase!.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return { error: "Nicht eingeloggt" };
    const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/super-admin-api`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    return res.json();
  };

  const toggleActive = async (id: string, active: boolean) => {
    if (!supabase) return;
    await callApi({ action: "toggle-active", restaurantId: id, active: !active });
    void load();
  };

  const deleteRestaurant = async (id: string, name: string) => {
    if (!supabase) return;
    if (!window.confirm(`Restaurant "${name}" wirklich löschen? Alle Daten gehen verloren!`)) return;
    const result = await callApi({ action: "delete", restaurantId: id });
    if (result?.error) {
      alert(`Fehler beim Löschen: ${result.error}`);
      return;
    }
    void load();
  };

  const reassignOwner = async (restaurantId: string, restaurantName: string) => {
    if (!supabase || !reassignEmail.trim()) return;
    setReassigning(true);
    setReassignError(null);
    setReassignSuccess(null);

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) { setReassignError("Sitzung abgelaufen."); setReassigning(false); return; }

    // Use invite-customer edge function: it finds existing user or sends invite
    // We pass a special flag to skip restaurant creation
    const res = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/invite-customer`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({
          email: reassignEmail.trim(),
          restaurantName,
          slug: `__reassign__${restaurantId}`,
          reassignRestaurantId: restaurantId,
        }),
      }
    );

    const json = await res.json() as { success?: boolean; message?: string; error?: string };
    setReassigning(false);
    if (!res.ok || json.error) {
      setReassignError(json.error ?? "Fehler beim Zuordnen.");
      return;
    }
    setReassignSuccess(json.message ?? `Inhaber auf ${reassignEmail.trim()} geändert.`);
    setReassignId(null);
    setReassignEmail("");
    void load();
  };

  const upgradePlan = async (restaurantId: string, plan: Plan) => {
    if (!supabase) return;
    setUpgradingId(restaurantId);
    await callApi({ action: "upgrade", restaurantId, plan });
    setUpgradingId(null);
    void load();
  };

  const syncLexoffice = async () => {
    if (!supabase) return;
    setLexofficeResult(null);
    setLexofficeError(null);
    setLexofficeSyncing(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) { setLexofficeError("Sitzung abgelaufen."); return; }
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/lexoffice-sync`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json() as { synced?: number; errors?: { id: string; error: string }[]; message?: string; error?: string; hint?: string };
      if (!res.ok || data.error) {
        setLexofficeError(data.hint ?? data.error ?? `HTTP ${res.status}`);
        return;
      }
      setLexofficeResult({ synced: data.synced ?? 0, errors: data.errors ?? [], message: data.message });
    } catch (err) {
      setLexofficeError("Verbindungsfehler. Bitte erneut versuchen.");
      console.error("Lexoffice sync:", err);
    } finally {
      setLexofficeSyncing(false);
    }
  };

  const addDomain = async () => {
    if (!supabase || !newDomain.trim() || !newDomainRestId) return;
    setAddingDomain(true);
    await supabase.from("custom_domains").insert([{
      domain: newDomain.trim().toLowerCase(),
      restaurant_id: newDomainRestId,
      verified: true,
    }]);
    setNewDomain("");
    setNewDomainRestId("");
    setAddingDomain(false);
    void load();
  };

  const deleteDomain = async (id: number) => {
    if (!supabase) return;
    await supabase.from("custom_domains").delete().eq("id", id);
    void load();
  };

  if (checking) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="animate-spin" size={32} /></div>;
  }

  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-warm-cream px-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm space-y-4 rounded-lg border border-warm-dark/15 bg-white p-6 shadow-sm">
          <h1 className="font-serif text-2xl font-bold">Super-Admin Login</h1>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-Mail" required aria-label="E-Mail"
            className="w-full rounded-sm border border-warm-dark/20 px-3 py-2.5 text-sm focus:border-accent focus:outline-none" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Passwort" required aria-label="Passwort"
            className="w-full rounded-sm border border-warm-dark/20 px-3 py-2.5 text-sm focus:border-accent focus:outline-none" />
          {loginError && <p className="text-sm text-red-600">{loginError}</p>}
          <button type="submit" disabled={loginLoading}
            className="w-full rounded-sm bg-warm-dark py-2.5 text-sm font-medium text-warm-cream disabled:opacity-60">
            {loginLoading ? <Loader2 className="mx-auto animate-spin" size={16} /> : "Anmelden"}
          </button>
        </form>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-warm-cream">
        <div className="text-center">
          <p className="text-lg font-medium text-warm-dark">Kein Zugriff.</p>
          <p className="text-sm text-warm-dark/60 mt-2">Dein Account hat keine Super-Admin-Berechtigung.</p>
          <button onClick={() => supabase?.auth.signOut()} className="mt-4 text-sm text-accent underline">Abmelden</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-warm-cream px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-accent">Plattform</p>
            <h1 className="font-serif text-3xl font-bold">Super-Admin</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void load()} className="flex items-center gap-1 rounded-sm border border-warm-dark/20 px-3 py-2 text-sm hover:bg-warm-dark hover:text-warm-cream">
              <RefreshCw size={14} /> Aktualisieren
            </button>
            <button onClick={() => supabase?.auth.signOut()} className="rounded-sm border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50">
              Logout
            </button>
          </div>
        </div>

        {/* Neues Restaurant */}
        <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
          <h2 className="font-serif text-xl font-semibold mb-4">Neues Restaurant anlegen</h2>
          {createSuccess && <p className="mb-3 text-sm text-green-600 bg-green-50 border border-green-200 rounded-sm px-3 py-2">{createSuccess}</p>}
          {createError && <p className="mb-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-sm px-3 py-2">{createError}</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sa-new-slug" className="mb-1 block text-xs font-medium text-warm-dark/70">Slug (URL-Name)</label>
              <input id="sa-new-slug" value={newSlug} onChange={(e) => setNewSlug(e.target.value)} placeholder="cuccineta"
                className="w-full rounded-sm border border-warm-dark/20 px-3 py-2 text-sm focus:border-accent focus:outline-none" />
              <p className="mt-0.5 text-xs text-warm-dark/40">cuccineta.deine-domain.app</p>
            </div>
            <div>
              <label htmlFor="sa-new-name" className="mb-1 block text-xs font-medium text-warm-dark/70">Restaurant Name</label>
              <input id="sa-new-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Cuccineta"
                className="w-full rounded-sm border border-warm-dark/20 px-3 py-2 text-sm focus:border-accent focus:outline-none" />
            </div>
            <div>
              <label htmlFor="sa-new-email" className="mb-1 block text-xs font-medium text-warm-dark/70">Admin E-Mail — Einladung senden (optional)</label>
              <input id="sa-new-email" value={newOwnerEmail} onChange={(e) => setNewOwnerEmail(e.target.value)} placeholder="admin@cuccineta.de" type="email"
                className="w-full rounded-sm border border-warm-dark/20 px-3 py-2 text-sm focus:border-accent focus:outline-none" />
              <p className="mt-0.5 text-xs text-warm-dark/40">
                Mit E-Mail: Kunde erhält eine Einladung. Ohne E-Mail: Restaurant gehört dir selbst als Vorlage — bearbeitbar über "Bearbeiten" unten, später per "Inhaber zuordnen" übertragbar.
              </p>
            </div>
          </div>
          <button
            onClick={() => void createRestaurant()}
            disabled={creating || !newSlug.trim() || !newName.trim()}
            className="mt-3 flex items-center gap-1.5 rounded-sm bg-warm-dark px-4 py-2 text-sm text-warm-cream disabled:opacity-50"
          >
            <Plus size={14} /> {creating ? "Erstelle…" : "Restaurant erstellen"}
          </button>
        </section>

        {/* Restaurants-Liste */}
        <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
          <h2 className="font-serif text-xl font-semibold mb-4">
            Restaurants ({restaurants.length})
          </h2>
          {reassignSuccess && <p className="mb-3 text-sm text-green-600 bg-green-50 border border-green-200 rounded-sm px-3 py-2">{reassignSuccess}</p>}
          {isLoading ? (
            <p className="text-center py-6 text-warm-dark/40 text-sm">Lädt…</p>
          ) : restaurants.length === 0 ? (
            <p className="text-center py-6 text-warm-dark/40 text-sm">Noch keine Restaurants.</p>
          ) : (
            <div className="divide-y divide-warm-dark/10">
              {restaurants.map((r) => {
                const restDomains = domains.filter((d) => d.restaurant_id === r.id);
                return (
                  <div key={r.id} className="py-4 flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium">{r.name}</p>
                        <span className={`text-xs rounded-full px-2 py-0.5 ${r.active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
                          {r.active ? "aktiv" : "inaktiv"}
                        </span>
                        {r.plan === "pro" ? (
                          <span className="flex items-center gap-1 text-xs rounded-full px-2 py-0.5 bg-amber-100 text-amber-700 font-semibold">
                            <Zap size={10} /> Pro
                          </span>
                        ) : (
                          <span className="text-xs rounded-full px-2 py-0.5 bg-warm-cream border border-warm-dark/20 text-warm-dark/50">
                            Free
                          </span>
                        )}
                        {r.owner_user_id === superAdminUserId ? (
                          <span className="text-xs rounded-full px-2 py-0.5 bg-blue-100 text-blue-700">
                            Vorlage (eigene)
                          </span>
                        ) : r.owner_email ? (
                          <span className="text-xs text-warm-dark/40">{r.owner_email}</span>
                        ) : (
                          <span className="text-xs rounded-full px-2 py-0.5 bg-blue-100 text-blue-700">
                            Vorlage — kein Inhaber
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-warm-dark/50 mt-0.5">Slug: <code className="bg-warm-cream px-1 rounded">{r.slug}</code></p>
                      <p className="text-xs text-warm-dark/40 mt-0.5 font-mono truncate">ID: {r.id}</p>
                      <div className="mt-1.5">
                        {reassignId === r.id ? (
                          <div className="flex flex-col gap-1.5">
                            <div className="flex gap-1.5 items-center">
                              <input
                                type="email"
                                value={reassignEmail}
                                onChange={(e) => setReassignEmail(e.target.value)}
                                placeholder="neue@email.de"
                                aria-label="Neue E-Mail für Eigentümer"
                                autoFocus
                                className="rounded-sm border border-warm-dark/20 px-2 py-1 text-xs focus:border-accent focus:outline-none w-44"
                              />
                              <button
                                onClick={() => void reassignOwner(r.id, r.name)}
                                disabled={reassigning || !reassignEmail.trim()}
                                className="rounded-sm bg-accent px-2 py-1 text-xs text-accent-foreground disabled:opacity-50"
                              >
                                {reassigning ? "…" : "Zuordnen"}
                              </button>
                              <button
                                onClick={() => { setReassignId(null); setReassignEmail(""); setReassignError(null); }}
                                className="text-xs text-warm-dark/40 hover:text-warm-dark px-1"
                              >
                                Abbrechen
                              </button>
                            </div>
                            {reassignError && <p className="text-xs text-red-600">{reassignError}</p>}
                          </div>
                        ) : (
                          <button
                            onClick={() => { setReassignId(r.id); setReassignEmail(""); setReassignError(null); setReassignSuccess(null); }}
                            className="flex items-center gap-1 text-xs text-warm-dark/40 hover:text-accent transition-colors"
                          >
                            <Mail size={10} />
                            {r.owner_user_id ? "Inhaber ändern" : "Inhaber zuordnen"}
                          </button>
                        )}
                      </div>
                      {restDomains.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {restDomains.map((d) => (
                            <span key={d.id} className="flex items-center gap-1 text-xs bg-warm-cream border border-warm-dark/15 rounded-sm px-2 py-0.5">
                              <Globe size={10} /> {d.domain}
                              {d.verified && <span className="text-green-600">✓</span>}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 shrink-0">
                      {/* Plan toggle */}
                      {upgradingId === r.id ? (
                        <Loader2 size={14} className="animate-spin text-warm-dark/40" />
                      ) : r.plan === "pro" ? (
                        <button
                          onClick={() => void upgradePlan(r.id, "free")}
                          className="px-2 py-1 text-xs rounded-sm border border-amber-300 text-amber-700 hover:bg-amber-50 whitespace-nowrap"
                        >
                          → Free
                        </button>
                      ) : (
                        <button
                          onClick={() => void upgradePlan(r.id, "pro")}
                          className="flex items-center gap-1 px-2 py-1 text-xs rounded-sm bg-amber-500 text-white hover:bg-amber-600 whitespace-nowrap"
                        >
                          <ArrowUpCircle size={12} /> → Pro
                        </button>
                      )}
                      <a
                        href={r.owner_user_id === superAdminUserId ? `/admin?restaurant=${r.id}` : `/admin?preview=${r.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-2 py-1 text-xs rounded-sm border border-warm-dark/20 hover:bg-warm-dark hover:text-warm-cream whitespace-nowrap"
                        title="Webseite bearbeiten — Medien, Menü, Texte usw."
                      >
                        <ExternalLink size={12} /> Bearbeiten
                      </a>
                      <button
                        onClick={() => void toggleActive(r.id, r.active)}
                        className="px-2 py-1 text-xs rounded-sm border border-warm-dark/20 hover:bg-warm-dark/5"
                      >
                        {r.active ? "Deaktivieren" : "Aktivieren"}
                      </button>
                      <button
                        onClick={() => void deleteRestaurant(r.id, r.name)}
                        className="p-1.5 text-red-400 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Buchhaltung / Lexoffice */}
        <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <BookOpen size={16} className="text-accent" />
            <h2 className="font-serif text-xl font-semibold">Buchhaltung — Lexoffice</h2>
          </div>
          <p className="text-xs text-warm-dark/50 mb-4">
            Exportiert alle bezahlten Abonnement-Rechnungen als Ausgangsbelege in dein Lexoffice-Konto.
            Bereits exportierte Rechnungen werden übersprungen (Idempotenz).
          </p>

          {lexofficeError && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-red-500" />
              <p className="text-sm text-red-700">{lexofficeError}</p>
            </div>
          )}

          {lexofficeResult && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2.5">
              <CheckCircle size={14} className="mt-0.5 shrink-0 text-green-600" />
              <div>
                <p className="text-sm font-medium text-green-800">
                  {lexofficeResult.message ?? `${lexofficeResult.synced} Rechnung${lexofficeResult.synced !== 1 ? "en" : ""} exportiert`}
                </p>
                {lexofficeResult.errors.length > 0 && (
                  <p className="mt-0.5 text-xs text-amber-700">{lexofficeResult.errors.length} Fehler — Details in der Server-Konsole.</p>
                )}
              </div>
            </div>
          )}

          <button
            onClick={() => void syncLexoffice()}
            disabled={lexofficeSyncing}
            className="flex items-center gap-2 rounded-sm bg-warm-dark px-4 py-2 text-sm font-medium text-warm-cream disabled:opacity-50"
          >
            {lexofficeSyncing ? <Loader2 size={14} className="animate-spin" /> : <BookOpen size={14} />}
            {lexofficeSyncing ? "Exportiere…" : "Zu Lexoffice exportieren"}
          </button>
          <p className="mt-2 text-xs text-warm-dark/35">
            Benötigt: <code className="bg-warm-cream px-1 rounded">LEXOFFICE_API_KEY</code> in der Server-Konfiguration (.env).
          </p>
        </section>

        {/* Prioritätssupport */}
        <SupportAdminTab />

        {/* Custom Domains */}
        <section className="rounded-lg border border-warm-dark/15 bg-white p-5 shadow-sm">
          <h2 className="font-serif text-xl font-semibold mb-4">Custom Domains</h2>
          <p className="text-xs text-warm-dark/50 mb-4">
            Wenn ein Restaurant eine eigene Domain kauft (z.B. cuccineta.de), trage sie hier ein.
            Das Restaurant muss einen CNAME auf deine Vercel-Domain setzen.
          </p>
          <div className="flex gap-2 mb-4">
            <select
              value={newDomainRestId}
              onChange={(e) => setNewDomainRestId(e.target.value)}
              className="flex-1 rounded-sm border border-warm-dark/20 px-3 py-2 text-sm focus:border-accent focus:outline-none"
            >
              <option value="">Restaurant wählen…</option>
              {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.slug})</option>)}
            </select>
            <input
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="cuccineta.de"
              className="flex-1 rounded-sm border border-warm-dark/20 px-3 py-2 text-sm focus:border-accent focus:outline-none"
            />
            <button
              onClick={() => void addDomain()}
              disabled={addingDomain || !newDomain.trim() || !newDomainRestId}
              className="flex items-center gap-1 rounded-sm bg-warm-dark px-3 py-2 text-sm text-warm-cream disabled:opacity-50"
            >
              <Plus size={14} /> Hinzufügen
            </button>
          </div>
          {domains.length === 0 ? (
            <p className="text-sm text-warm-dark/40">Noch keine Custom Domains.</p>
          ) : (
            <div className="divide-y divide-warm-dark/10">
              {domains.map((d) => {
                const rest = restaurants.find((r) => r.id === d.restaurant_id);
                return (
                  <div key={d.id} className="py-3 flex items-center gap-3">
                    <Globe size={14} className="text-warm-dark/40 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{d.domain}</p>
                      <p className="text-xs text-warm-dark/50">{rest?.name ?? d.restaurant_id}</p>
                    </div>
                    <span className={`text-xs rounded-full px-2 py-0.5 ${d.verified ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                      {d.verified ? "verifiziert" : "ausstehend"}
                    </span>
                    <button onClick={() => void deleteDomain(d.id)} className="p-1 text-red-400 hover:text-red-600">
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

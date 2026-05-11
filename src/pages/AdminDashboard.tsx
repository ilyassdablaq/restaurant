import { FormEvent, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { restaurantConfig } from "@/config/restaurant";
import { setTenantCache } from "@/hooks/useTenant";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Seo from "@/components/Seo";
import { ReservationsTab } from "./admin/ReservationsTab";
import { MenuTab } from "./admin/MenuTab";
import { CareerTab } from "./admin/CareerTab";
import { MediaTab } from "./admin/MediaTab";
import { SettingsTab } from "./admin/SettingsTab";
import { RatingsTab } from "./admin/RatingsTab";

type Tab = "reservierungen" | "speisekarte" | "karriere" | "bewertungen" | "medien" | "einstellungen";

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [inputEmail, setInputEmail] = useState("");
  const [inputPassword, setInputPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("reservierungen");

  // Passwort-Setzen nach Invite / Recovery
  const [isInviteFlow, setIsInviteFlow] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Passwort vergessen
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // restaurant_id + slug des eingeloggten Admins
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [restaurantSlug, setRestaurantSlug] = useState<string | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(false);
  const [noRestaurantError, setNoRestaurantError] = useState(false);

  const loadRestaurantForUser = async (userId: string) => {
    if (!supabase) return;
    setLoadingRestaurant(true);
    setNoRestaurantError(false);

    const { data } = await (supabase as any)
      .from("restaurants")
      .select("id, slug, name")
      .eq("owner_user_id", userId)
      .eq("active", true)
      .maybeSingle();

    setLoadingRestaurant(false);

    if (data) {
      setRestaurantId(data.id);
      setRestaurantSlug(data.slug);
      setTenantCache({ id: data.id, slug: data.slug, name: data.name });
    } else {
      setNoRestaurantError(true);
    }
  };

  useEffect(() => {
    if (!supabase) return;

    // Detect invite token in URL hash — only type=invite needs password setup
    const hash = window.location.hash;
    if (hash.includes("type=invite")) {
      setIsInviteFlow(true);
      setSessionChecked(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setIsAuthenticated(true);
        void loadRestaurantForUser(data.session.user.id);
      }
      setSessionChecked(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsInviteFlow(true);
        return;
      }
      // type=signup confirmation link: Supabase signs the user in automatically
      if (event === "SIGNED_IN" && session) {
        setIsAuthenticated(true);
        setSessionChecked(true);
        window.history.replaceState(null, "", "/admin");
        void loadRestaurantForUser(session.user.id);
        return;
      }
      setIsAuthenticated(!!session);
      if (session) {
        void loadRestaurantForUser(session.user.id);
      } else {
        setRestaurantId(null);
        setRestaurantSlug(null);
      }
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) {
      setLoginError(t("admin.error_no_supabase"));
      return;
    }
    setLoginError(null);
    setIsLoginLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: inputEmail.trim(),
      password: inputPassword,
    });

    setIsLoginLoading(false);

    if (error) {
      setLoginError(t("admin.login_error_wrong"));
      return;
    }

    setIsAuthenticated(true);
    if (data.session) {
      void loadRestaurantForUser(data.session.user.id);
    }
  };

  const handleSetPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("Das Passwort muss mindestens 8 Zeichen lang sein.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Die Passwörter stimmen nicht überein.");
      return;
    }
    if (!supabase) return;
    setPasswordLoading(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPasswordLoading(false);
    if (error) {
      setPasswordError(error.message);
      return;
    }
    // Password set — now get session and load restaurant
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      setIsInviteFlow(false);
      setIsAuthenticated(true);
      window.history.replaceState(null, "", "/admin");
      void loadRestaurantForUser(data.session.user.id);
    }
  };

  const handleForgotPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) return;
    setResetError(null);
    setResetLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(resetEmail.trim(), {
      redirectTo: `${window.location.origin}/admin`,
    });
    setResetLoading(false);
    if (error) {
      setResetError(error.message);
      return;
    }
    setResetSent(true);
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setRestaurantId(null);
    setRestaurantSlug(null);
  };

  const TAB_LABELS: Record<Tab, string> = {
    reservierungen: t("admin.tab_reservations"),
    speisekarte: t("admin.tab_menu"),
    karriere: t("admin.tab_career"),
    bewertungen: t("admin.tab_ratings"),
    medien: t("admin.tab_media"),
    einstellungen: t("admin.tab_settings"),
  };

  return (
    <>
      <Seo
        title={`${t("admin.dashboard")} – ${restaurantConfig.admin.title}`}
        description="Internes Admin-Dashboard."
        path="/admin"
        noindex
        hreflang={false}
      />
      <main className="min-h-screen bg-warm-cream text-warm-dark">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-10">
          {/* Header */}
          <div className="mb-5 flex items-center justify-between gap-3 sm:mb-8">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-[0.15em] text-accent sm:text-sm sm:tracking-[0.2em]">{restaurantConfig.admin.title}</p>
              <h1 className="font-serif text-2xl font-bold sm:text-4xl">{t("admin.dashboard")}</h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <LanguageSwitcher />
              {sessionChecked && (isAuthenticated && restaurantSlug ? (
                <a
                  href={`/?r=${restaurantSlug}`}
                  className="rounded-sm border border-warm-dark/20 px-3 py-2 text-xs font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream sm:px-4 sm:text-sm"
                >
                  {t("admin.to_website")}
                </a>
              ) : (
                <a
                  href="https://restaurant-six-gules.vercel.app"
                  className="rounded-sm border border-warm-dark/20 px-3 py-2 text-xs font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream sm:px-4 sm:text-sm"
                >
                  Homepage
                </a>
              ))}
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="rounded-sm border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 sm:px-4 sm:text-sm"
                >
                  Logout
                </button>
              )}
            </div>
          </div>

          {/* Invite flow: set password */}
          {isInviteFlow ? (
            <section className="mx-auto max-w-md rounded-lg border border-warm-dark/15 bg-white p-6 shadow-sm">
              <h2 className="font-serif text-2xl font-semibold">Passwort festlegen</h2>
              <p className="mt-2 text-sm text-warm-dark/70">Wähle ein Passwort für dein Konto, um dich zukünftig einzuloggen.</p>
              <form onSubmit={handleSetPassword} className="mt-5 space-y-3" noValidate>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Neues Passwort (min. 8 Zeichen)"
                  className="w-full rounded-sm border border-warm-dark/20 bg-warm-cream px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                  required
                  autoComplete="new-password"
                  minLength={8}
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Passwort bestätigen"
                  className="w-full rounded-sm border border-warm-dark/20 bg-warm-cream px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                  required
                  autoComplete="new-password"
                />
                {passwordError && (
                  <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{passwordError}</p>
                )}
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="w-full rounded-sm bg-warm-dark px-4 py-2.5 text-sm font-medium text-warm-cream transition-colors hover:bg-warm-dark/90 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {passwordLoading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : "Passwort speichern & einloggen"}
                </button>
              </form>
            </section>
          ) : !isAuthenticated ? (
            <section className="mx-auto max-w-md rounded-lg border border-warm-dark/15 bg-white p-6 shadow-sm">
              {forgotMode ? (
                <>
                  <h2 className="font-serif text-2xl font-semibold">Passwort zurücksetzen</h2>
                  <p className="mt-2 text-sm text-warm-dark/70">Gib deine E-Mail-Adresse ein — wir schicken dir einen Reset-Link.</p>
                  {resetSent ? (
                    <p className="mt-5 rounded-sm border border-green-200 bg-green-50 px-3 py-3 text-sm text-green-700">
                      Reset-Link wurde gesendet. Bitte überprüfe dein Postfach.
                    </p>
                  ) : (
                    <form onSubmit={handleForgotPassword} className="mt-5 space-y-3" noValidate>
                      <input
                        type="email"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="E-Mail"
                        className="w-full rounded-sm border border-warm-dark/20 bg-warm-cream px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                        required
                        autoComplete="email"
                      />
                      {resetError && (
                        <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{resetError}</p>
                      )}
                      <button
                        type="submit"
                        disabled={resetLoading}
                        className="w-full rounded-sm bg-warm-dark px-4 py-2.5 text-sm font-medium text-warm-cream transition-colors hover:bg-warm-dark/90 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {resetLoading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : "Reset-Link senden"}
                      </button>
                    </form>
                  )}
                  <p className="mt-4 text-center text-sm text-warm-dark/60">
                    <button type="button" onClick={() => { setForgotMode(false); setResetSent(false); setResetError(null); }} className="font-medium text-accent hover:underline">
                      Zurück zum Login
                    </button>
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-serif text-2xl font-semibold">{t("admin.login_title")}</h2>
                  <p className="mt-2 text-sm text-warm-dark/70">{t("admin.login_desc")}</p>
                  <form onSubmit={handleLogin} className="mt-5 space-y-3" noValidate>
                    <input
                      type="email"
                      value={inputEmail}
                      onChange={(e) => setInputEmail(e.target.value)}
                      placeholder="E-Mail"
                      className="w-full rounded-sm border border-warm-dark/20 bg-warm-cream px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                      required
                      autoComplete="email"
                    />
                    <div>
                      <input
                        type="password"
                        value={inputPassword}
                        onChange={(e) => setInputPassword(e.target.value)}
                        placeholder={t("admin.password_placeholder")}
                        className="w-full rounded-sm border border-warm-dark/20 bg-warm-cream px-4 py-2.5 text-sm focus:border-accent focus:outline-none"
                        required
                        autoComplete="current-password"
                      />
                      <div className="mt-1 text-right">
                        <button
                          type="button"
                          onClick={() => { setForgotMode(true); setResetEmail(inputEmail); }}
                          className="text-xs text-accent hover:underline"
                        >
                          Passwort vergessen?
                        </button>
                      </div>
                    </div>
                    {loginError && (
                      <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{loginError}</p>
                    )}
                    <button
                      type="submit"
                      disabled={isLoginLoading}
                      className="w-full rounded-sm bg-warm-dark px-4 py-2.5 text-sm font-medium text-warm-cream transition-colors hover:bg-warm-dark/90 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isLoginLoading ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : t("admin.login_btn")}
                    </button>
                  </form>
                  <p className="mt-4 text-center text-sm text-warm-dark/60">
                    Kein Konto?{" "}
                    <a href="/register" className="font-medium text-accent hover:underline">
                      Jetzt registrieren
                    </a>
                  </p>
                </>
              )}
            </section>
          ) : loadingRestaurant ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="animate-spin text-accent" size={32} />
            </div>
          ) : noRestaurantError ? (
            <section className="mx-auto max-w-md rounded-lg border border-red-200 bg-red-50 p-6 text-center">
              <p className="font-medium text-red-700">Kein Restaurant gefunden.</p>
              <p className="mt-2 text-sm text-red-600">
                Diesem Account ist kein Restaurant zugeordnet. Bitte kontaktiere den Super-Admin.
              </p>
              <button
                onClick={() => void handleLogout()}
                className="mt-4 text-sm text-red-600 underline"
              >
                Abmelden
              </button>
            </section>
          ) : restaurantId ? (
            <>
              {/* Tabs */}
              <div className="sticky top-0 z-10 -mx-4 mb-5 bg-warm-cream/95 backdrop-blur-sm px-4 sm:mx-0 sm:px-0 sm:static sm:bg-transparent sm:backdrop-blur-none">
                <div className="flex gap-0.5 overflow-x-auto border-b border-warm-dark/15 scrollbar-none">
                  {(["reservierungen", "speisekarte", "karriere", "bewertungen", "medien", "einstellungen"] as Tab[]).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors min-h-[48px] sm:px-5 ${
                        activeTab === tab
                          ? "border-b-2 border-accent text-accent"
                          : "text-warm-dark/50 hover:text-warm-dark"
                      }`}
                    >
                      {TAB_LABELS[tab]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pb-10">
                <div className={activeTab === "reservierungen" ? "" : "hidden"}><ReservationsTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "speisekarte" ? "" : "hidden"}><MenuTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "karriere" ? "" : "hidden"}><CareerTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "bewertungen" ? "" : "hidden"}><RatingsTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "medien" ? "" : "hidden"}><MediaTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "einstellungen" ? "" : "hidden"}><SettingsTab restaurantId={restaurantId} /></div>
              </div>
            </>
          ) : null}
        </div>
      </main>
    </>
  );
};

export default AdminDashboard;

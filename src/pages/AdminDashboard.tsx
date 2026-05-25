import { FormEvent, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Loader2, ChefHat, Smartphone,
  Settings, Palette, Newspaper, CalendarDays, UtensilsCrossed,
  Briefcase, Star, Image as ImageIcon, CreditCard, User as UserIcon,
  ArrowLeft, ChevronRight,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { hasSupabaseConfig, supabase } from "@/integrations/client";
import { setTenantCache, clearTenantCache } from "@/hooks/useTenant";
import { clearSettingsCache } from "@/hooks/useRestaurantSettings";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Seo from "@/components/Seo";
import { ReservationsTab } from "./admin/ReservationsTab";
import { MenuTab } from "./admin/MenuTab";
import { CareerTab } from "./admin/CareerTab";
import { MediaTab } from "./admin/MediaTab";
import { SettingsTab } from "./admin/SettingsTab";
import { RatingsTab } from "./admin/RatingsTab";
import { AccountTab } from "./admin/AccountTab";
import { NewsTab } from "./admin/NewsTab";
import { BillingTab } from "./admin/BillingTab";
import { DesignTab } from "./admin/DesignTab";
import { OnboardingWizard } from "@/components/admin/OnboardingWizard";

type Tab = "einstellungen" | "reservierungen" | "speisekarte" | "karriere" | "bewertungen" | "medien" | "konto" | "neuigkeiten" | "abrechnung" | "design";

// Icon per section — shown in the iOS-style mobile drill-down list.
const TAB_ICONS: Record<Tab, typeof Settings> = {
  einstellungen:  Settings,
  design:         Palette,
  neuigkeiten:    Newspaper,
  speisekarte:    UtensilsCrossed,
  medien:         ImageIcon,
  karriere:       Briefcase,
  reservierungen: CalendarDays,
  bewertungen:    Star,
  abrechnung:     CreditCard,
  konto:          UserIcon,
};

// Mobile menu order — single continuous list, no group separators.
// Same sequence as the desktop tab row.
const MOBILE_TABS: Tab[] = [
  "einstellungen", "design", "neuigkeiten",
  "speisekarte", "medien", "karriere",
  "reservierungen", "bewertungen", "abrechnung", "konto",
];

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [inputEmail, setInputEmail] = useState("");
  const [inputPassword, setInputPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const VALID_TABS: Tab[] = ["einstellungen", "design", "neuigkeiten", "reservierungen", "speisekarte", "karriere", "bewertungen", "medien", "abrechnung", "konto"];

  function tabFromHash(): Tab {
    const hash = window.location.hash.replace("#", "");
    if (VALID_TABS.includes(hash as Tab)) return hash as Tab;
    // If returning from Stripe/PayPal, open billing tab
    const params = new URLSearchParams(window.location.search);
    const billing = params.get("billing");
    if (billing) return "abrechnung";
    return "einstellungen";
  }

  const [activeTab, setActiveTab] = useState<Tab>(tabFromHash);

  // Mobile uses an iOS-Settings-style drill-down: a vertical list at the root,
  // tap a row to enter the section, back-button to return. The flag is true
  // when the URL has no specific tab hash — that's the "menu" state.
  const [showMobileList, setShowMobileList] = useState<boolean>(() => {
    const hash = window.location.hash.replace("#", "");
    return !VALID_TABS.includes(hash as Tab);
  });

  const navigateTab = (tab: Tab) => {
    setActiveTab(tab);
    setShowMobileList(false);
    window.history.replaceState(null, "", `/admin#${tab}`);
    // Each transition resets the scroll so the next screen always lands at
    // its own top — otherwise the section opens already scrolled down to
    // wherever the user was in the list.
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const backToMobileList = () => {
    setShowMobileList(true);
    window.history.replaceState(null, "", `/admin`);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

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
  const [restaurantPlan, setRestaurantPlan] = useState<"free" | "pro" | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(false);
  const [noRestaurantError, setNoRestaurantError] = useState(false);

  // User account data
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userCreatedAt, setUserCreatedAt] = useState<string | null>(null);

  // Onboarding
  const [showOnboarding, setShowOnboarding] = useState(false);

  const loadRestaurantForUser = async (userId: string) => {
    if (!supabase) return;
    setLoadingRestaurant(true);
    setNoRestaurantError(false);

    const { data } = await supabase
      .from("restaurants")
      .select("id, slug, name, plan")
      .eq("owner_user_id", userId)
      .eq("active", true)
      .maybeSingle();

    setLoadingRestaurant(false);

    if (data) {
      setRestaurantId(data.id);
      setRestaurantSlug(data.slug);
      setRestaurantPlan(data.plan ?? "free");
      setTenantCache({ id: data.id, slug: data.slug, name: data.name });
      // Onboarding state lives in the DB so a second browser/incognito session
      // doesn't re-prompt; localStorage acts only as a fast warm cache.
      const lsKey = `ros_onboarding_${data.id}`;
      if (localStorage.getItem(lsKey)) {
        // Already completed in this browser — trust the cache, skip the DB check.
      } else {
        const { data: row } = await supabase
          .from("restaurant_settings")
          .select("value")
          .eq("restaurant_id", data.id)
          .eq("key", "onboardingCompleted")
          .maybeSingle();
        if (row?.value) {
          // Completed in another browser — warm the cache and skip the wizard.
          localStorage.setItem(lsKey, "1");
        } else {
          setShowOnboarding(true);
        }
      }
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
        setUserEmail(data.session.user.email ?? null);
        setUserCreatedAt(data.session.user.created_at ?? null);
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
        setUserEmail(session.user.email ?? null);
        setUserCreatedAt(session.user.created_at ?? null);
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

    if (!rememberMe) {
      // Session-only login: remove persisted Supabase tokens so browser restart requires re-login
      Object.keys(localStorage)
        .filter((k) => k.startsWith("sb-"))
        .forEach((k) => localStorage.removeItem(k));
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
    document.documentElement.classList.remove("dark");
    // Clear all caches so demo and other slugs resolve fresh after logout
    if (restaurantId) clearSettingsCache(restaurantId);
    clearTenantCache();
    setIsAuthenticated(false);
    setRestaurantId(null);
    setRestaurantSlug(null);
    setRestaurantPlan(null);
    window.history.replaceState(null, "", "/admin");
    navigate("/");
  };

  const TAB_LABELS: Record<Tab, string> = {
    einstellungen: t("admin.tab_settings"),
    reservierungen: t("admin.tab_reservations"),
    speisekarte: t("admin.tab_menu"),
    karriere: t("admin.tab_career"),
    bewertungen: t("admin.tab_ratings"),
    medien: t("admin.tab_media"),
    konto: t("admin.tab_account"),
    neuigkeiten: t("admin.tab_news"),
    abrechnung: t("admin.tab_billing"),
    design: t("admin.tab_design"),
  };

  const inputCls = "w-full rounded-md border border-border/70 bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 transition-colors";
  const labelCls = "block text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground mb-1.5";
  const btnCls = "group w-full rounded-md bg-foreground px-4 py-3 text-sm font-semibold text-background tracking-wide transition-all shadow-lg shadow-foreground/15 hover:bg-foreground/90 hover:shadow-xl hover:shadow-foreground/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center gap-2";
  const cardCls = "rounded-xl border border-border/70 bg-card p-8 shadow-xl shadow-foreground/[0.04]";

  // Full-screen unauthenticated layouts
  if (isInviteFlow || (!isAuthenticated && sessionChecked)) {
    return (
      <>
        <Seo title={`${t("admin.dashboard")}`} description="Internes Admin-Dashboard." path="/admin" noindex hreflang={false} />
        <div className="min-h-screen flex bg-warm-cream">
          {/* Left branding panel */}
          <div className="relative hidden lg:flex lg:w-5/12 xl:w-2/5 flex-col justify-between overflow-hidden bg-foreground px-10 py-12 xl:px-14">
            {/* Subtle grid + glow */}
            <div
              aria-hidden
              className="absolute inset-0 opacity-[0.04] pointer-events-none"
              style={{
                backgroundImage:
                  "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
                backgroundSize: "48px 48px",
                maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
                WebkitMaskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
              }}
            />
            <div aria-hidden className="absolute -top-32 -right-24 w-80 h-80 rounded-full bg-accent/20 blur-[80px] pointer-events-none" />
            <div aria-hidden className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-accent/10 blur-[60px] pointer-events-none" />

            <div className="relative">
              <Link to="/" className="group flex items-center gap-2 mb-16 w-fit">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-background text-foreground group-hover:bg-accent group-hover:text-accent-foreground transition-colors">
                  <ChefHat size={16} />
                </div>
                <span className="font-serif text-lg font-semibold text-background tracking-tight">Rest-OS</span>
              </Link>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-background/75 mb-5">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {t("admin.brand_eyebrow")}
              </div>
              <h2 className="font-serif text-3xl xl:text-[2.5rem] font-bold text-background leading-[1.1] tracking-[-0.015em] mb-6">
                {t("admin.brand_headline").split("\n").map((line, i) => (
                  <span key={i}>{line}{i === 0 && <br />}</span>
                ))}
              </h2>
              <p className="text-background/60 text-sm font-light leading-relaxed mb-10 max-w-sm">
                {t("admin.brand_desc")}
              </p>
              <div className="space-y-4">
                {[
                  t("admin.brand_f1"),
                  t("admin.brand_f2"),
                  t("admin.brand_f3"),
                  t("admin.brand_f4"),
                ].map((f) => (
                  <div key={f} className="flex items-center gap-3">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent/25">
                      <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4L3.5 6.5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-background"/></svg>
                    </div>
                    <span className="text-sm text-background/75">{f}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="relative text-xs text-background/30">© {new Date().getFullYear()} Rest-OS</p>
          </div>

          {/* Right form panel */}
          <div className="flex flex-1 flex-col items-center justify-center bg-warm-cream px-6 py-12">
            {/* Logo above the form — always visible, links back to landing */}
            <Link to="/" className="group mb-8 flex items-center gap-2" aria-label="Rest-OS – zur Startseite">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-foreground text-background group-hover:bg-accent transition-colors">
                <ChefHat size={16} />
              </div>
              <span className="font-serif text-lg font-semibold text-foreground tracking-tight">Rest-OS</span>
            </Link>

            <div className="w-full max-w-sm">
              {isInviteFlow ? (
                <div className={cardCls}>
                  <div className="mb-6">
                    <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-accent font-semibold mb-3">
                      <span className="h-px w-5 bg-accent/60" />
                      {t("admin.invite_eyebrow")}
                    </p>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground tracking-[-0.01em]">{t("admin.invite_title")}</h1>
                    <p className="mt-2 text-sm text-muted-foreground font-light leading-relaxed">{t("admin.invite_desc")}</p>
                  </div>
                  <form onSubmit={handleSetPassword} className="space-y-4" noValidate>
                    <div>
                      <label className={labelCls}>{t("admin.invite_new_label")}</label>
                      <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t("admin.invite_new_placeholder")} className={inputCls} required autoComplete="new-password" minLength={8} />
                    </div>
                    <div>
                      <label className={labelCls}>{t("admin.invite_confirm_label")}</label>
                      <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder={t("admin.invite_confirm_placeholder")} className={inputCls} required autoComplete="new-password" />
                    </div>
                    {passwordError && <p className="rounded-md bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">{passwordError}</p>}
                    <button type="submit" disabled={passwordLoading} className={btnCls}>
                      {passwordLoading ? <Loader2 size={16} className="animate-spin" /> : t("admin.invite_submit")}
                    </button>
                  </form>
                </div>
              ) : forgotMode ? (
                <div className={cardCls}>
                  <div className="mb-6">
                    <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-accent font-semibold mb-3">
                      <span className="h-px w-5 bg-accent/60" />
                      {t("admin.forgot_eyebrow")}
                    </p>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground tracking-[-0.01em]">{t("admin.forgot_title")}</h1>
                    <p className="mt-2 text-sm text-muted-foreground font-light leading-relaxed">{t("admin.forgot_desc")}</p>
                  </div>
                  {resetSent ? (
                    <div className="rounded-md border border-green-200 bg-green-50 px-4 py-4 text-sm text-green-700">
                      <p className="font-medium">{t("admin.forgot_sent_title")}</p>
                      <p className="mt-1 text-green-600">{t("admin.forgot_sent_desc")}</p>
                    </div>
                  ) : (
                    <form onSubmit={handleForgotPassword} className="space-y-4" noValidate>
                      <div>
                        <label className={labelCls}>{t("admin.forgot_email_label")}</label>
                        <input type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder={t("admin.login_email_placeholder")} className={inputCls} required autoComplete="email" />
                      </div>
                      {resetError && <p className="rounded-md bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">{resetError}</p>}
                      <button type="submit" disabled={resetLoading} className={btnCls}>
                        {resetLoading ? <Loader2 size={16} className="animate-spin" /> : t("admin.forgot_submit")}
                      </button>
                    </form>
                  )}
                  <p className="mt-6 text-center text-sm text-muted-foreground">
                    <button type="button" onClick={() => { setForgotMode(false); setResetSent(false); setResetError(null); }} className="font-medium text-accent hover:underline">
                      {t("admin.forgot_back")}
                    </button>
                  </p>
                </div>
              ) : (
                <div className={cardCls}>
                  <div className="mb-6">
                    <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-accent font-semibold mb-3">
                      <span className="h-px w-5 bg-accent/60" />
                      {t("admin.login_eyebrow")}
                    </p>
                    <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground tracking-[-0.01em]">{t("admin.login_title")}</h1>
                  </div>
                  <form onSubmit={handleLogin} className="space-y-4" noValidate>
                    <div>
                      <label className={labelCls}>{t("admin.login_email_label")}</label>
                      <input type="email" value={inputEmail} onChange={(e) => setInputEmail(e.target.value)} placeholder={t("admin.login_email_placeholder")} className={inputCls} required autoComplete="email" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className={labelCls} style={{margin:0}}>{t("admin.login_password_label")}</label>
                        <button type="button" onClick={() => { setForgotMode(true); setResetEmail(inputEmail); }} className="text-xs font-medium text-accent hover:underline">
                          {t("admin.login_forgot")}
                        </button>
                      </div>
                      <input type="password" value={inputPassword} onChange={(e) => setInputPassword(e.target.value)} placeholder="••••••••" className={inputCls} required autoComplete="current-password" />
                    </div>
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded border-border accent-[hsl(var(--accent))] cursor-pointer"
                      />
                      <span className="text-sm text-muted-foreground">{t("admin.login_remember_me")}</span>
                    </label>
                    {loginError && <p className="rounded-md bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">{loginError}</p>}
                    <button type="submit" disabled={isLoginLoading} className={btnCls}>
                      {isLoginLoading ? <Loader2 size={16} className="animate-spin" /> : t("admin.login_btn")}
                    </button>
                  </form>
                  <div className="mt-6 border-t border-border/60 pt-5 text-center">
                    <p className="text-sm text-muted-foreground">
                      {t("admin.login_no_account")}{" "}
                      <Link to="/register" className="font-semibold text-accent hover:underline">{t("admin.login_register_link")}</Link>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Seo
        title={`${t("admin.dashboard")}`}
        description="Internes Admin-Dashboard."
        path="/admin"
        noindex
        hreflang={false}
      />
      <main className="min-h-screen bg-warm-cream text-warm-dark overflow-x-hidden">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-8 lg:px-10">
          {/* Header */}
          <div className="mb-5 sm:mb-8">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-serif text-2xl font-bold sm:text-4xl">{t("admin.dashboard")}</h1>
                  {restaurantPlan === "pro" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                      ⚡ Pro
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {/* Theme + language: only in main row on desktop */}
                <div className="hidden sm:flex items-center gap-2">
                  <LanguageSwitcher />
                </div>
                {sessionChecked && (isAuthenticated && restaurantSlug ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        // Open the public site in a narrow popup so the owner can
                        // sanity-check mobile layout without DevTools. Some browsers
                        // ignore the size hint when popup blocking kicks in — the
                        // user can still resize the new window manually.
                        window.open(
                          `/?r=${encodeURIComponent(restaurantSlug)}`,
                          "rs-mobile-preview",
                          "width=420,height=850,noopener,noreferrer",
                        );
                      }}
                      aria-label={t("admin.open_mobile", { defaultValue: "Mobile-Vorschau" })}
                      title={t("admin.open_mobile", { defaultValue: "Mobile-Vorschau" })}
                      // Hidden on mobile — the device IS mobile, so a phone-shaped
                      // popup of the same browser isn't useful.
                      className="hidden sm:flex items-center justify-center rounded-sm border border-warm-dark/20 p-2 text-warm-dark/70 transition-colors hover:bg-warm-dark hover:text-warm-cream"
                    >
                      <Smartphone size={14} />
                    </button>
                    <a
                      href={`/?r=${restaurantSlug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-sm border border-warm-dark/20 px-3 py-2 text-xs font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream sm:px-4 sm:text-sm"
                    >
                      {t("admin.to_website")}
                    </a>
                  </>
                ) : (
                  <a
                    href="https://restaurant-six-gules.vercel.app"
                    className="rounded-sm border border-warm-dark/20 px-3 py-2 text-xs font-medium transition-colors hover:bg-warm-dark hover:text-warm-cream sm:px-4 sm:text-sm"
                  >
                    Homepage
                  </a>
                ))}
                {isAuthenticated && (
                  /* Hidden on mobile — same action lives at the bottom of the
                     mobile drill-down list so it doesn't crowd the header. */
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="hidden sm:inline-flex rounded-sm border border-red-200 px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 sm:px-4 sm:text-sm"
                  >
                    {t("admin.sign_out")}
                  </button>
                )}
              </div>
            </div>
            {/* Mobile: language switcher on a second row */}
            <div className="mt-2 flex items-center gap-2 sm:hidden">
              <LanguageSwitcher />
            </div>
          </div>

          {showOnboarding && restaurantId && (
            <OnboardingWizard
              restaurantId={restaurantId}
              restaurantSlug={restaurantSlug}
              onComplete={() => setShowOnboarding(false)}
            />
          )}

          {loadingRestaurant ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="animate-spin text-accent" size={32} />
            </div>
          ) : noRestaurantError ? (
            <section className="mx-auto max-w-md rounded-lg border border-red-200 bg-red-50 p-6 text-center">
              <p className="font-medium text-red-700">{t("admin.no_restaurant_title")}</p>
              <p className="mt-2 text-sm text-red-600">{t("admin.no_restaurant_desc")}</p>
              <button
                onClick={() => void handleLogout()}
                className="mt-4 text-sm text-red-600 underline"
              >
                {t("admin.sign_out")}
              </button>
            </section>
          ) : restaurantId ? (
            <>
              {/* ── Mobile: iOS-Settings-style drill-down list ────────── */}
              {showMobileList && (
                <div className="sm:hidden space-y-5">
                  {/* One continuous card holding every section row. */}
                  <div className="overflow-hidden rounded-xl border border-warm-dark/12 bg-white shadow-sm">
                    {MOBILE_TABS.map((tab, idx) => {
                      const Icon = TAB_ICONS[tab];
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => navigateTab(tab)}
                          className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors active:bg-warm-cream/60 hover:bg-warm-cream/40 ${
                            idx > 0 ? "border-t border-warm-dark/8" : ""
                          }`}
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                            <Icon size={17} />
                          </span>
                          <span className="flex-1 text-[15px] font-medium text-warm-dark">
                            {TAB_LABELS[tab]}
                          </span>
                          <ChevronRight size={18} className="text-warm-dark/25" />
                        </button>
                      );
                    })}
                  </div>

                  {/* Logout — destructive action in its own card at the very bottom,
                      same pattern iOS uses for "Sign Out of Apple ID". */}
                  <div className="overflow-hidden rounded-xl border border-red-200 bg-white shadow-sm">
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center justify-center px-4 py-3.5 text-[15px] font-semibold text-red-600 transition-colors active:bg-red-50"
                    >
                      {t("admin.sign_out")}
                    </button>
                  </div>
                </div>
              )}

              {/* ── Mobile: back button + section title sitting under the
                  main header. No sticky / negative margin — it scrolls with
                  the page like a normal subheading, keeping the main header
                  visible above (matches the previous layout). */}
              {!showMobileList && (
                <div className="sm:hidden -mx-4 mb-4 flex items-center gap-2 border-b border-warm-dark/10 bg-warm-cream/60 px-4 py-2.5">
                  <button
                    type="button"
                    onClick={backToMobileList}
                    aria-label={t("admin.back_to_menu", { defaultValue: "Zurück" })}
                    className="flex items-center gap-1.5 text-sm font-medium text-accent active:opacity-70 min-h-[40px] -ml-2 pl-2 pr-3"
                  >
                    <ArrowLeft size={18} />
                    <span>{t("admin.back_to_menu", { defaultValue: "Zurück" })}</span>
                  </button>
                  <h2 className="ml-auto font-serif text-base font-semibold text-warm-dark">
                    {TAB_LABELS[activeTab]}
                  </h2>
                </div>
              )}

              {/* ── Desktop tabs (hidden on mobile) ───────────────────── */}
              <div className="hidden sm:block sticky top-0 z-10 mb-5 bg-warm-cream/95 backdrop-blur-sm sm:static sm:bg-transparent sm:backdrop-blur-none">
                <div className="flex gap-0.5 overflow-x-auto border-b border-warm-dark/15 scrollbar-none">
                  {(["einstellungen", "design", "neuigkeiten", "reservierungen", "speisekarte", "karriere", "bewertungen", "medien", "abrechnung", "konto"] as Tab[]).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => navigateTab(tab)}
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

              {/* ── Tab content ───────────────────────────────────────── */}
              {/* Hidden on mobile while in the list view; always visible on desktop. */}
              <div className={`pb-10 ${showMobileList ? "hidden sm:block" : ""}`}>
                <div className={activeTab === "reservierungen" ? "" : "hidden"}><ReservationsTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "speisekarte" ? "" : "hidden"}><MenuTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "karriere" ? "" : "hidden"}><CareerTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "bewertungen" ? "" : "hidden"}><RatingsTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "medien" ? "" : "hidden"}><MediaTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "einstellungen" ? "" : "hidden"}><SettingsTab restaurantId={restaurantId} plan={restaurantPlan} /></div>
                <div className={activeTab === "neuigkeiten" ? "" : "hidden"}><NewsTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "design" ? "" : "hidden"}><DesignTab restaurantId={restaurantId} /></div>
                <div className={activeTab === "abrechnung" ? "" : "hidden"}><BillingTab /></div>
                <div className={activeTab === "konto" ? "" : "hidden"}><AccountTab userEmail={userEmail} createdAt={userCreatedAt} plan={restaurantPlan} onAccountDeleted={() => { setIsAuthenticated(false); setRestaurantId(null); setRestaurantSlug(null); }} /></div>
              </div>
            </>
          ) : null}
        </div>
      </main>
    </>
  );
};

export default AdminDashboard;

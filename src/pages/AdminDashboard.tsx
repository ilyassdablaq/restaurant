import { FormEvent, useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Loader2, ChefHat, Smartphone,
  Settings, Palette, Newspaper, CalendarDays, UtensilsCrossed,
  Briefcase, Star, Image as ImageIcon, CreditCard, User as UserIcon,
  ArrowLeft, ChevronRight, ChevronDown, Check, Store, LifeBuoy, LayoutGrid, Truck, Sprout, LogOut, Megaphone, Search,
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
import { SeoTab } from "./admin/SeoTab";
import { RatingsTab } from "./admin/RatingsTab";
import { AccountTab } from "./admin/AccountTab";
import { NewsTab } from "./admin/NewsTab";
import { PopupTab } from "./admin/PopupTab";
import { BillingTab } from "./admin/BillingTab";
import { DesignTab } from "./admin/DesignTab";
import { SupportTab } from "./admin/SupportTab";
import { ExtraTab } from "./admin/ExtraTab";
import { DeliveryTab } from "./admin/DeliveryTab";
import { TgtwTab } from "./admin/TgtwTab";
import { OnboardingWizard } from "@/components/admin/OnboardingWizard";
// SaaS admin theme — scoped via data-admin-theme="saas" on <html> (set in an
// effect below while this page is mounted), imported here so it ships in the
// lazy admin chunk, not the landing bundle.
import "@/styles/admin-saas.css";

type Tab = "einstellungen" | "reservierungen" | "lieferung" | "toogood" | "speisekarte" | "karriere" | "bewertungen" | "medien" | "konto" | "neuigkeiten" | "popup" | "abrechnung" | "design" | "support" | "extra" | "seo";

// Icon per section — shown in the iOS-style mobile drill-down list.
const TAB_ICONS: Record<Tab, typeof Settings> = {
  einstellungen:  Settings,
  design:         Palette,
  seo:            Search,
  neuigkeiten:    Newspaper,
  popup:          Megaphone,
  speisekarte:    UtensilsCrossed,
  medien:         ImageIcon,
  karriere:       Briefcase,
  reservierungen: CalendarDays,
  lieferung:      Truck,
  toogood:        Sprout,
  bewertungen:    Star,
  abrechnung:     CreditCard,
  support:        LifeBuoy,
  konto:          UserIcon,
  extra:          LayoutGrid,
};

// Mobile menu order — single continuous list, no group separators.
// Same sequence as the desktop tab row.
const MOBILE_TABS: Tab[] = [
  "einstellungen", "design", "seo", "neuigkeiten", "popup", "extra",
  "speisekarte", "medien", "karriere",
  "reservierungen", "lieferung", "toogood", "bewertungen", "abrechnung", "support", "konto",
];

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  // The SaaS shell (sidebar + topbar, Linear/Vercel-style) is the only admin
  // design. The attribute activates the scoped theme CSS and is removed when
  // leaving /admin so it never leaks into the public site.
  useEffect(() => {
    document.documentElement.setAttribute("data-admin-theme", "saas");
    return () => document.documentElement.removeAttribute("data-admin-theme");
  }, []);

  const [inputEmail, setInputEmail] = useState("");
  const [inputPassword, setInputPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [isLoginLoading, setIsLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const VALID_TABS: Tab[] = ["einstellungen", "design", "seo", "neuigkeiten", "popup", "extra", "reservierungen", "lieferung", "toogood", "speisekarte", "karriere", "bewertungen", "medien", "abrechnung", "support", "konto"];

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

  // Preserves ?restaurant=<id> (set by selectRestaurant) across tab/hash
  // changes — otherwise switching tabs would drop which restaurant is active
  // and a reload would fall back to the first one a super admin owns.
  const currentSearch = () => window.location.search;

  const navigateTab = (tab: Tab) => {
    setActiveTab(tab);
    setShowMobileList(false);
    window.history.replaceState(null, "", `/admin${currentSearch()}#${tab}`);
    // Each transition resets the scroll so the next screen always lands at
    // its own top — otherwise the section opens already scrolled down to
    // wherever the user was in the list.
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const backToMobileList = () => {
    setShowMobileList(true);
    window.history.replaceState(null, "", `/admin${currentSearch()}`);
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

  // restaurant_id + slug des aktuell ausgewählten Restaurants
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [restaurantSlug, setRestaurantSlug] = useState<string | null>(null);
  const [restaurantPlan, setRestaurantPlan] = useState<"free" | "pro" | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState(false);
  const [noRestaurantError, setNoRestaurantError] = useState(false);

  // Which user we've already loaded the dashboard for. Supabase re-fires
  // onAuthStateChange (SIGNED_IN / TOKEN_REFRESHED / INITIAL_SESSION) every time
  // the browser tab regains focus; without this guard each tab switch would
  // re-run loadRestaurantForUser — and the SIGNED_IN branch would strip the
  // ?restaurant= param from the URL, snapping a super admin back to the first
  // template they own instead of the one they had open.
  const loadedUserIdRef = useRef<string | null>(null);

  // Mirror of restaurantId readable from callbacks. loadRestaurantForUser is
  // invoked from the auth listener, whose closure captures the state from the
  // first render (always null) — the ref gives it the live value.
  const restaurantIdRef = useRef<string | null>(null);

  // Alle Restaurants, die dem eingeloggten Account gehören. Normalerweise
  // genau eines — ein Super-Admin kann aber mehrere "Vorlagen" besitzen, um
  // Interessenten zu zeigen, wie ihre Webseite aussehen könnte (siehe
  // RestaurantSwitcher unten).
  type OwnedRestaurant = { id: string; slug: string; name: string; plan: string | null };
  const [ownedRestaurants, setOwnedRestaurants] = useState<OwnedRestaurant[]>([]);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  // True when a super admin opened a restaurant they don't own via the
  // "Bearbeiten" button in /super-admin (?preview=<id>) — e.g. to help a
  // real customer who's stuck. Billing/Account are hidden in this mode since
  // those act on the logged-in super admin's own account, not the previewed
  // restaurant.
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [previewRestaurantName, setPreviewRestaurantName] = useState<string | null>(null);

  // Owning several "template" restaurants — and the sidebar switcher that goes
  // with it — is a super-admin-only capability. Regular customers always manage
  // exactly one restaurant.
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  // User account data
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userCreatedAt, setUserCreatedAt] = useState<string | null>(null);

  // Onboarding
  const [showOnboarding, setShowOnboarding] = useState(false);

  const checkOnboarding = async (id: string) => {
    if (!supabase) return;
    // Onboarding state lives in the DB so a second browser/incognito session
    // doesn't re-prompt; localStorage acts only as a fast warm cache.
    const lsKey = `ros_onboarding_${id}`;
    if (localStorage.getItem(lsKey)) return;
    const { data: row } = await supabase
      .from("restaurant_settings")
      .select("value")
      .eq("restaurant_id", id)
      .eq("key", "onboardingCompleted")
      .maybeSingle();
    if (row?.value) {
      // Completed in another browser — warm the cache and skip the wizard.
      localStorage.setItem(lsKey, "1");
    } else {
      setShowOnboarding(true);
    }
  };

  const selectRestaurant = (r: OwnedRestaurant) => {
    restaurantIdRef.current = r.id;
    setRestaurantId(r.id);
    setRestaurantSlug(r.slug);
    setRestaurantPlan((r.plan as "free" | "pro") ?? "free");
    setTenantCache({ id: r.id, slug: r.slug, name: r.name });
    setShowOnboarding(false);
    setSwitcherOpen(false);
    void checkOnboarding(r.id);
    // Persist which restaurant is active across reloads.
    const url = new URL(window.location.href);
    url.searchParams.set("restaurant", r.id);
    window.history.replaceState(null, "", `${url.pathname}?${url.searchParams.toString()}${url.hash}`);
  };

  const loadRestaurantForUser = async (userId: string) => {
    if (!supabase) return;
    setLoadingRestaurant(true);
    setNoRestaurantError(false);

    // Super-admin status gates two capabilities: the ?preview= flow (editing a
    // restaurant they don't own, e.g. for support) and the multi-restaurant
    // switcher — owning several "template" restaurants is super-admin-only.
    // Verified server-side too via RLS (is_super_admin()); resolved once here.
    const { data: saRow } = await supabase
      .from("super_admins")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    const superAdmin = !!saRow;
    setIsSuperAdmin(superAdmin);

    // ?preview=<id> lets a super admin help out on a restaurant they don't own.
    // A regular owner's stray ?preview= param is silently ignored.
    const previewId = new URLSearchParams(window.location.search).get("preview");
    if (previewId && superAdmin) {
      const { data: previewData } = await supabase
        .from("restaurants")
        .select("id, slug, name, plan")
        .eq("id", previewId)
        .maybeSingle();

      setLoadingRestaurant(false);
      if (previewData) {
        restaurantIdRef.current = previewData.id;
        setRestaurantId(previewData.id);
        setRestaurantSlug(previewData.slug);
        setRestaurantPlan((previewData.plan as "free" | "pro") ?? "free");
        setTenantCache({ id: previewData.id, slug: previewData.slug, name: previewData.name });
        setIsPreviewMode(true);
        setPreviewRestaurantName(previewData.name);
      } else {
        setNoRestaurantError(true);
      }
      return;
    }

    const { data } = await supabase
      .from("restaurants")
      .select("id, slug, name, plan")
      .eq("owner_user_id", userId)
      .eq("active", true)
      .order("created_at", { ascending: true });

    setLoadingRestaurant(false);

    if (!data || data.length === 0) {
      setNoRestaurantError(true);
      return;
    }

    setOwnedRestaurants(data);
    // Only super admins may switch between several restaurants; a regular owner
    // always lands on their (single) restaurant, ignoring any ?restaurant= param.
    const wantedId = superAdmin ? new URLSearchParams(window.location.search).get("restaurant") : null;
    const found = data.find((r) => r.id === wantedId);
    if (found) {
      selectRestaurant(found);
      return;
    }

    // Nothing to switch to. Never *leave* a restaurant that's already open:
    // this function re-runs on auth events (token refresh on tab refocus), and
    // falling through to data[0] here is what bounced a super admin from the
    // template they were editing back to their first one. It also covers the
    // super_admins lookup above failing silently — that would blank out
    // wantedId and, before this guard, silently switch templates.
    if (restaurantIdRef.current && data.some((r) => r.id === restaurantIdRef.current)) {
      return;
    }

    // First load with no usable ?restaurant= — fall back to the first one.
    selectRestaurant(data[0]);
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
      if (data.session && loadedUserIdRef.current !== data.session.user.id) {
        loadedUserIdRef.current = data.session.user.id;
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
      // Supabase re-fires SIGNED_IN / TOKEN_REFRESHED / INITIAL_SESSION every
      // time the tab regains focus. Once the dashboard is loaded for this user,
      // ignore the repeats — otherwise switching to another tab and back would
      // reset the URL (dropping ?restaurant=) and snap a super admin back to
      // the first template instead of the one they had open.
      if (session && loadedUserIdRef.current === session.user.id) {
        setIsAuthenticated(true);
        return;
      }
      // type=signup confirmation link: Supabase signs the user in automatically
      if (event === "SIGNED_IN" && session) {
        loadedUserIdRef.current = session.user.id;
        setIsAuthenticated(true);
        setSessionChecked(true);
        setUserEmail(session.user.email ?? null);
        setUserCreatedAt(session.user.created_at ?? null);
        // Supabase leaves its auth tokens in the URL *hash* after a confirmation
        // or invite link — drop the hash but keep the query string, so
        // ?restaurant= (and ?preview=) survive. Replacing with a bare "/admin"
        // wiped them, which sent a super admin back to their first template.
        window.history.replaceState(null, "", `/admin${currentSearch()}`);
        void loadRestaurantForUser(session.user.id);
        return;
      }
      setIsAuthenticated(!!session);
      if (session) {
        loadedUserIdRef.current = session.user.id;
        void loadRestaurantForUser(session.user.id);
      } else {
        loadedUserIdRef.current = null;
        restaurantIdRef.current = null;
        setRestaurantId(null);
        setRestaurantSlug(null);
      }
    });
    return () => listener.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Respond to ?restaurant= URL changes (e.g. when super admin creates a new template
  // and clicks "Bearbeiten" link) — ensures restaurantId state stays in sync with URL
  useEffect(() => {
    if (!isSuperAdmin || ownedRestaurants.length === 0) return;

    const checkAndSwitchRestaurant = () => {
      const wantedId = new URLSearchParams(window.location.search).get("restaurant");
      // Only switch if a restaurant ID is in the URL and differs from current
      if (wantedId && wantedId !== restaurantId) {
        const found = ownedRestaurants.find((r) => r.id === wantedId);
        if (found) {
          selectRestaurant(found);
        }
      }
    };

    checkAndSwitchRestaurant();

    // Respond to browser back/forward (popstate) events
    window.addEventListener("popstate", checkAndSwitchRestaurant);
    return () => window.removeEventListener("popstate", checkAndSwitchRestaurant);
  }, [isSuperAdmin, ownedRestaurants, restaurantId]);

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
    // Reset scroll so the dashboard opens at the top (esp. on mobile, where the
    // login form may have been scrolled down).
    window.scrollTo(0, 0);
    if (data.session) {
      loadedUserIdRef.current = data.session.user.id;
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
      loadedUserIdRef.current = data.session.user.id;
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
    loadedUserIdRef.current = null;
    restaurantIdRef.current = null;
    setIsAuthenticated(false);
    setRestaurantId(null);
    setRestaurantSlug(null);
    setRestaurantPlan(null);
    window.history.replaceState(null, "", "/admin");
    navigate("/");
    // Land at the top of the page after logout instead of keeping the
    // dashboard's scroll position.
    window.scrollTo(0, 0);
  };

  const TAB_LABELS: Record<Tab, string> = {
    einstellungen: t("admin.tab_settings"),
    seo: t("admin.tab_seo", { defaultValue: "SEO & GEO" }),
    reservierungen: t("admin.tab_reservations"),
    lieferung: t("admin.tab_delivery", { defaultValue: "Lieferung" }),
    toogood: t("admin.tab_tgtw", { defaultValue: "Too Good To Waste" }),
    speisekarte: t("admin.tab_menu"),
    karriere: t("admin.tab_career"),
    bewertungen: t("admin.tab_ratings"),
    medien: t("admin.tab_media"),
    konto: t("admin.tab_account"),
    neuigkeiten: t("admin.tab_news"),
    popup: t("admin.tab_popup", { defaultValue: "Pop-up" }),
    abrechnung: t("admin.tab_billing"),
    design: t("admin.tab_design"),
    support: "Support",
    extra: "Extra",
  };

  // SaaS sidebar: identical tabs, grouped Linear/Supabase-style.
  // Billing and Account act on the LOGGED-IN user's own subscription/account,
  // not the previewed restaurant — hide them in preview mode so a super admin
  // can't accidentally cancel their own plan or delete their own account
  // while helping out on a restaurant they don't own.
  const SAAS_NAV_GROUPS: { label: string | null; tabs: Tab[] }[] = [
    { label: null, tabs: ["einstellungen", "design", "seo", "extra"] },
    { label: t("admin.nav_group_content", { defaultValue: "Inhalte" }), tabs: ["speisekarte", "medien", "neuigkeiten", "popup", "karriere"] },
    { label: t("admin.nav_group_operations", { defaultValue: "Betrieb" }), tabs: ["reservierungen", "lieferung", "toogood", "bewertungen"] },
    { label: t("admin.nav_group_account", { defaultValue: "Konto" }), tabs: isPreviewMode ? ["support"] : ["abrechnung", "support", "konto"] },
  ].filter((group) => group.tabs.length > 0);

  // text-base (16px) on mobile prevents iOS Safari from auto-zooming when an input
  // is focused; sm:text-sm keeps the original 14px look on larger screens.
  const inputCls = "w-full rounded-sm border border-border bg-white px-3.5 py-2.5 text-base sm:text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-colors";
  const labelCls = "block text-sm font-medium text-foreground mb-1.5";
  const btnCls = "w-full flex items-center justify-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed";

  // Full-screen unauthenticated layouts
  if (isInviteFlow || (!isAuthenticated && sessionChecked)) {
    return (
      <>
        <Seo title={`${t("admin.dashboard")}`} description="Internes Admin-Dashboard." path="/admin" noindex hreflang={false} />
        <div className="admin-shell min-h-screen bg-white font-sans">
          {/* Header */}
          <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-border/40">
            <div className="container mx-auto flex items-center justify-between px-4 sm:px-6 py-3.5">
              <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <ChefHat size={20} className="text-accent" />
                <span className="font-serif text-base sm:text-lg font-semibold text-foreground tracking-wide">
                  Rest-OS
                </span>
              </Link>
              <div className="flex items-center gap-4">
                <LanguageSwitcher />
                <Link
                  to="/register"
                  className="hidden sm:flex items-center gap-2 rounded-sm border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
                >
                  {t("admin.login_register_link")}
                </Link>
              </div>
            </div>
          </header>

          <main className="pt-24 pb-16 px-4 sm:px-6">
            <div className="container mx-auto max-w-md">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
              >
                <ArrowLeft size={14} />
                {t("register.back")}
              </Link>

              {isInviteFlow ? (
                <>
                  <div className="mb-8">
                    <p className="text-accent text-xs uppercase tracking-[0.2em] font-medium mb-2">
                      {t("admin.invite_eyebrow")}
                    </p>
                    <h1 className="font-serif text-3xl font-bold text-foreground mb-2">
                      {t("admin.invite_title")}
                    </h1>
                    <p className="text-sm text-muted-foreground leading-relaxed">{t("admin.invite_desc")}</p>
                  </div>
                  <form onSubmit={handleSetPassword} className="space-y-5" noValidate>
                    <div>
                      <label className={labelCls}>{t("admin.invite_new_label")}</label>
                      <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder={t("admin.invite_new_placeholder")} className={inputCls} required autoComplete="new-password" minLength={8} />
                    </div>
                    <div>
                      <label className={labelCls}>{t("admin.invite_confirm_label")}</label>
                      <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder={t("admin.invite_confirm_placeholder")} className={inputCls} required autoComplete="new-password" />
                    </div>
                    {passwordError && <p className="rounded-sm border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{passwordError}</p>}
                    <button type="submit" disabled={passwordLoading} className={btnCls}>
                      {passwordLoading ? <Loader2 size={16} className="animate-spin" /> : t("admin.invite_submit")}
                    </button>
                  </form>
                </>
              ) : forgotMode ? (
                <>
                  <div className="mb-8">
                    <p className="text-accent text-xs uppercase tracking-[0.2em] font-medium mb-2">
                      {t("admin.forgot_eyebrow")}
                    </p>
                    <h1 className="font-serif text-3xl font-bold text-foreground mb-2">
                      {t("admin.forgot_title")}
                    </h1>
                    <p className="text-sm text-muted-foreground leading-relaxed">{t("admin.forgot_desc")}</p>
                  </div>
                  {resetSent ? (
                    <div className="rounded-sm border border-green-200 bg-green-50 px-4 py-4 text-sm text-green-700">
                      <p className="font-medium">{t("admin.forgot_sent_title")}</p>
                      <p className="mt-1 text-green-600">{t("admin.forgot_sent_desc")}</p>
                    </div>
                  ) : (
                    <form onSubmit={handleForgotPassword} className="space-y-5" noValidate>
                      <div>
                        <label className={labelCls}>{t("admin.forgot_email_label")}</label>
                        <input type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} placeholder={t("admin.login_email_placeholder")} className={inputCls} required autoComplete="email" />
                      </div>
                      {resetError && <p className="rounded-sm border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{resetError}</p>}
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
                </>
              ) : (
                <>
                  <div className="mb-8">
                    <p className="text-accent text-xs uppercase tracking-[0.2em] font-medium mb-2">
                      {t("admin.login_eyebrow")}
                    </p>
                    <h1 className="font-serif text-3xl font-bold text-foreground mb-2">
                      {t("admin.login_title")}
                    </h1>
                  </div>
                  <form onSubmit={handleLogin} className="space-y-5" noValidate>
                    <div>
                      <label className={labelCls}>{t("admin.login_email_label")}</label>
                      <input type="email" value={inputEmail} onChange={(e) => setInputEmail(e.target.value)} placeholder={t("admin.login_email_placeholder")} className={inputCls} required autoComplete="email" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-sm font-medium text-foreground">{t("admin.login_password_label")}</label>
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
                    {loginError && <p className="rounded-sm border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{loginError}</p>}
                    <button type="submit" disabled={isLoginLoading} className={btnCls}>
                      {isLoginLoading ? <Loader2 size={16} className="animate-spin" /> : t("admin.login_btn")}
                    </button>
                  </form>
                  <p className="mt-6 text-center text-xs text-muted-foreground">
                    {t("admin.login_no_account")}{" "}
                    <Link to="/register" className="font-medium text-accent hover:underline">{t("admin.login_register_link")}</Link>
                  </p>
                </>
              )}
            </div>
          </main>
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
      <main className="admin-shell min-h-screen bg-white text-warm-dark overflow-x-hidden">
        {/* ── Fixed sidebar, desktop (lg+) only ─────────────────────────── */}
        {restaurantId && (
          <aside className="saas-sidebar fixed inset-y-0 left-0 z-30 hidden w-72 flex-col lg:flex">
            <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-border px-5">
              <ChefHat size={20} className="text-accent" />
              <span className="text-base font-semibold tracking-tight">Rest-OS</span>
              {restaurantPlan === "pro" && (
                <span className="ml-auto rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent">PRO</span>
              )}
            </div>
            {isSuperAdmin && ownedRestaurants.length > 1 && (
              <div className="relative shrink-0 border-b border-border px-3 py-3">
                <button
                  type="button"
                  onClick={() => setSwitcherOpen((v) => !v)}
                  className="flex w-full items-center gap-2 rounded-md border border-border bg-white px-3 py-2 text-sm font-medium hover:bg-muted"
                >
                  <Store size={15} className="shrink-0 text-warm-dark/40" />
                  <span className="flex-1 truncate text-left">
                    {ownedRestaurants.find((r) => r.id === restaurantId)?.name ?? "Restaurant wählen"}
                  </span>
                  <ChevronDown size={14} className="shrink-0 text-warm-dark/40" />
                </button>
                {switcherOpen && (
                  <ul className="absolute left-3 right-3 top-full z-40 mt-1 max-h-72 overflow-y-auto rounded-md border border-border bg-white py-1 shadow-lg">
                    {ownedRestaurants.map((r) => (
                      <li key={r.id}>
                        <button
                          type="button"
                          onClick={() => selectRestaurant(r)}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
                        >
                          {r.id === restaurantId ? <Check size={14} className="shrink-0 text-accent" /> : <span className="w-3.5 shrink-0" />}
                          <span className="truncate">{r.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <nav className="flex-1 overflow-y-auto px-3 py-4">
              {SAAS_NAV_GROUPS.map((group) => (
                <div key={group.label ?? "general"} className="mb-6 last:mb-0">
                  {group.label && (
                    <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-warm-dark/35">
                      {group.label}
                    </p>
                  )}
                  <ul className="space-y-1">
                    {group.tabs.map((tab) => {
                      const Icon = TAB_ICONS[tab];
                      const active = activeTab === tab;
                      return (
                        <li key={tab}>
                          <button
                            type="button"
                            onClick={() => navigateTab(tab)}
                            className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                              active
                                ? "bg-warm-dark/[0.06] text-warm-dark"
                                : "text-warm-dark/55 hover:bg-warm-dark/[0.04] hover:text-warm-dark"
                            }`}
                          >
                            <Icon size={17} className={active ? "text-accent" : "text-warm-dark/40"} />
                            <span className="truncate">{TAB_LABELS[tab]}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
            <div className="shrink-0 border-t border-border px-3 py-4">
              {userEmail && <p className="truncate px-3 pb-2.5 text-xs text-warm-dark/45">{userEmail}</p>}
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-warm-dark/55 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <LogOut size={17} />
                {t("admin.sign_out")}
              </button>
            </div>
          </aside>
        )}

        <div className={restaurantId ? "lg:pl-72" : ""}>
          {/* ── Top bar (all viewports) ───────────────────────────────── */}
          <header className="saas-topbar sticky top-0 z-20 flex h-16 items-center gap-3 px-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-2 lg:hidden">
                <ChefHat size={18} className="text-accent" />
                <span className="text-sm font-semibold tracking-tight">Rest-OS</span>
                {restaurantPlan === "pro" && (
                  <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent">PRO</span>
                )}
              </div>
              <h1 className="hidden min-w-0 truncate text-[15px] font-semibold tracking-tight lg:block">
                {TAB_LABELS[activeTab]}
              </h1>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                <LanguageSwitcher variant="dropdown" />
                {restaurantSlug && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        window.open(
                          `/?r=${encodeURIComponent(restaurantSlug)}`,
                          "rs-mobile-preview",
                          "width=420,height=850,noopener,noreferrer",
                        );
                      }}
                      aria-label={t("admin.open_mobile", { defaultValue: "Mobile-Vorschau" })}
                      title={t("admin.open_mobile", { defaultValue: "Mobile-Vorschau" })}
                      className="hidden h-8 w-8 items-center justify-center rounded-md border border-border bg-white text-warm-dark/60 transition-colors hover:bg-muted hover:text-warm-dark sm:flex"
                    >
                      <Smartphone size={14} />
                    </button>
                    <a
                      href={`/?r=${restaurantSlug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-8 items-center rounded-md border border-border bg-white px-3 text-xs font-medium transition-colors hover:bg-muted"
                    >
                      {t("admin.to_website")}
                    </a>
                  </>
                )}
              </div>
            </header>

          <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {isPreviewMode && restaurantId && (
            <div className="mb-5 flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              <span>
                Vorschau-Modus (Super-Admin) — du bearbeitest <strong>{previewRestaurantName ?? "dieses Restaurant"}</strong>. Änderungen werden direkt auf der öffentlichen Webseite sichtbar.
              </span>
              <a href="/super-admin" className="ml-auto shrink-0 underline hover:no-underline">Zur Restaurant-Übersicht</a>
            </div>
          )}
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
                /* Sidebar only exists at lg+, so the drill-down list also
                   covers tablets (sm–lg). */
                <div className="lg:hidden space-y-5">
                  {/* One continuous card holding every section row. */}
                  <div className="overflow-hidden rounded-xl border border-warm-dark/12 bg-white shadow-sm">
                    {MOBILE_TABS.filter((tab) => !isPreviewMode || (tab !== "abrechnung" && tab !== "konto")).map((tab, idx) => {
                      const Icon = TAB_ICONS[tab];
                      return (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => navigateTab(tab)}
                          className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors active:bg-muted/60 hover:bg-muted/40 ${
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
                <div className="lg:hidden -mx-4 mb-4 flex items-center gap-2 border-b border-warm-dark/10 bg-muted/60 px-4 py-2.5">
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

              {/* ── Tab content ───────────────────────────────────────── */}
              {/* Hidden on mobile while in the list view; always visible on desktop. */}
              <div className={`pb-10 ${showMobileList ? "hidden lg:block" : ""}`}>
                {restaurantId ? (
                  <>
                    <div className={activeTab === "reservierungen" ? "" : "hidden"}><ReservationsTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "lieferung" ? "" : "hidden"}><DeliveryTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "toogood" ? "" : "hidden"}><TgtwTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "speisekarte" ? "" : "hidden"}><MenuTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "karriere" ? "" : "hidden"}><CareerTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "bewertungen" ? "" : "hidden"}><RatingsTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "medien" ? "" : "hidden"}><MediaTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "einstellungen" ? "" : "hidden"}><SettingsTab restaurantId={restaurantId} plan={restaurantPlan} onNavigateToBilling={isPreviewMode ? undefined : () => navigateTab("abrechnung")} /></div>
                    <div className={activeTab === "seo" ? "" : "hidden"}><SeoTab restaurantId={restaurantId} restaurantSlug={restaurantSlug} onNavigateToSettings={() => navigateTab("einstellungen")} /></div>
                    <div className={activeTab === "neuigkeiten" ? "" : "hidden"}><NewsTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "popup" ? "" : "hidden"}><PopupTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "design" ? "" : "hidden"}><DesignTab restaurantId={restaurantId} /></div>
                    <div className={activeTab === "extra" ? "" : "hidden"}><ExtraTab restaurantId={restaurantId} /></div>
                    {!isPreviewMode && (
                      <>
                        <div className={activeTab === "abrechnung" ? "" : "hidden"}><BillingTab restaurantId={restaurantId} /></div>
                        <div className={activeTab === "konto" ? "" : "hidden"}><AccountTab userEmail={userEmail} createdAt={userCreatedAt} plan={restaurantPlan} onAccountDeleted={() => { loadedUserIdRef.current = null; restaurantIdRef.current = null; setIsAuthenticated(false); setRestaurantId(null); setRestaurantSlug(null); }} /></div>
                      </>
                    )}
                    <div className={activeTab === "support" ? "" : "hidden"}><SupportTab restaurantId={restaurantId} plan={restaurantPlan} onNavigateToBilling={isPreviewMode ? undefined : () => navigateTab("abrechnung")} /></div>
                  </>
                ) : (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 size={24} className="animate-spin text-warm-dark/40" />
                  </div>
                )}
              </div>
            </>
          ) : null}
          </div>
        </div>
      </main>
    </>
  );
};

export default AdminDashboard;

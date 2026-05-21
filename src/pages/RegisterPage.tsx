import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChefHat, ArrowRight, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { supabase, hasSupabaseConfig } from "@/integrations/client";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,78}[a-z0-9]$|^[a-z0-9]$/;
const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function toSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function RegisterPage() {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === "ar";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    document.title = "Rest-OS – Restaurant registrieren";
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const initialSlug = toSlug(searchParams.get("slug") ?? "");
  const [slug, setSlug] = useState(initialSlug);
  const [slugEdited, setSlugEdited] = useState(!!initialSlug);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleRestaurantNameChange = (value: string) => {
    setRestaurantName(value);
    if (!slugEdited) {
      setSlug(toSlug(value));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugEdited(true);
    setSlug(toSlug(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!hasSupabaseConfig || !supabase) {
      setError(t("register.error_no_supabase"));
      return;
    }

    const cleanSlug = slug.trim();
    if (!SLUG_RE.test(cleanSlug)) {
      setError(t("register.error_invalid_slug"));
      return;
    }

    if (!PASSWORD_RE.test(password)) {
      setError(t("register.error_password_weak"));
      return;
    }

    setLoading(true);
    try {
      const { data, error: fnError } = await supabase.functions.invoke("register-restaurant", {
        body: { email: email.trim(), password, restaurantName: restaurantName.trim(), slug: cleanSlug, consentVersion: "2026-05-01" },
      });

      if (fnError) {
        setError(t("register.error_generic"));
        return;
      }

      if (data?.error) {
        const errMap: Record<string, string> = {
          valid_email_required: t("register.error_invalid_email"),
          valid_restaurant_name_required: t("register.error_invalid_name"),
          valid_slug_required: t("register.error_invalid_slug"),
          invalid_slug_format: t("register.error_invalid_slug"),
          slug_taken: t("register.error_slug_taken"),
          name_taken: t("register.error_name_taken"),
          email_taken: t("register.error_email_taken"),
          valid_password_required: t("register.error_password_weak"),
        };
        setError(errMap[data.error] ?? t("register.error_generic"));
        return;
      }

      setSuccess(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm-cream font-sans" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-warm-cream/95 backdrop-blur-sm border-b border-border/40">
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
              to="/admin"
              className="hidden sm:flex items-center gap-2 rounded-sm border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary transition-colors"
            >
              {t("landing.admin_login")}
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
            <ArrowLeft size={14} className={isRtl ? "rotate-180" : ""} />
            {t("register.back")}
          </Link>

          {success ? (
            <div className="text-center py-10">
              <CheckCircle2 size={48} className="text-accent mx-auto mb-4" />
              <h1 className="font-serif text-2xl font-bold text-foreground mb-3">
                {t("register.success_title")}
              </h1>
              <p className="text-muted-foreground mb-6 leading-relaxed">
                {t("register.success_desc", { email: email.trim() })}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("register.login_hint")}{" "}
                <Link to="/admin" className="text-accent hover:underline">
                  {t("register.login_link")}
                </Link>
              </p>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <p className="text-accent text-xs uppercase tracking-[0.2em] font-medium mb-2">
                  {t("register.eyebrow")}
                </p>
                <h1 className="font-serif text-3xl font-bold text-foreground mb-2">
                  {t("register.title")}
                </h1>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* E-Mail */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    {t("register.email_label")}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("register.email_placeholder")}
                    className="w-full rounded-sm border border-border bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-colors"
                  />
                </div>

                {/* Passwort */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    {t("register.password_label")}
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t("register.password_placeholder")}
                    minLength={8}
                    autoComplete="new-password"
                    className="w-full rounded-sm border border-border bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-colors"
                  />
                  <p className="mt-1.5 text-xs text-muted-foreground">{t("register.password_hint")} {t("register.password_hint_strength")}</p>
                </div>

                {/* Restaurant-Name */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    {t("register.name_label")}
                  </label>
                  <input
                    type="text"
                    required
                    value={restaurantName}
                    onChange={(e) => handleRestaurantNameChange(e.target.value)}
                    placeholder={t("register.name_placeholder")}
                    minLength={2}
                    maxLength={100}
                    className="w-full rounded-sm border border-border bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition-colors"
                  />
                </div>

                {/* Slug */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    {t("register.slug_label")}
                  </label>
                  <div className="flex items-center rounded-sm border border-border bg-background focus-within:ring-2 focus-within:ring-accent/30 focus-within:border-accent transition-colors overflow-hidden">
                    <span className="px-3 py-2.5 text-sm text-muted-foreground bg-secondary/50 border-r border-border select-none shrink-0">
                      restaurantos.app/
                    </span>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      placeholder="mein-restaurant"
                      className="flex-1 px-3 py-2.5 text-sm bg-transparent focus:outline-none"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {t("register.slug_hint")}
                  </p>
                </div>

                {error && (
                  <div className="rounded-sm border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                  </div>
                )}

                <p className="text-center text-xs text-muted-foreground leading-relaxed">
                  {t("register.consent_pre")}{" "}
                  <Link
                    to="/platform/agb"
                    className="text-accent hover:underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("register.consent_agb")}
                  </Link>{" "}
                  {t("register.consent_mid")}{" "}
                  <Link
                    to="/platform/datenschutz"
                    className="text-accent hover:underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t("register.consent_privacy")}
                  </Link>{" "}
                  {t("register.consent_post")}
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-sm bg-accent px-6 py-3 text-sm font-medium text-accent-foreground hover:bg-accent/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      {t("register.submitting")}
                    </>
                  ) : (
                    <>
                      <ChefHat size={16} />
                      {t("register.submit")}
                      <ArrowRight size={14} className={isRtl ? "rotate-180" : ""} />
                    </>
                  )}
                </button>

                <p className="text-center text-xs text-muted-foreground">
                  {t("register.login_hint")}{" "}
                  <Link to="/admin" data-testid="login-hint-link" className="text-accent hover:underline">
                    {t("register.login_link")}
                  </Link>
                </p>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

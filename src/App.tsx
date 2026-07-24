import { useEffect, lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useSearchParams, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
// AccentColorProvider imports useRestaurantSettings → Supabase.
// Only needed on restaurant/admin pages — lazy so it never touches the landing-page bundle.
const AccentColorProvider = lazy(() =>
  import("@/components/AccentColorProvider").then(m => ({ default: m.AccentColorProvider }))
);
// Same reasoning as AccentColorProvider above — only restaurant pages need it.
const PopupAnnouncement = lazy(() =>
  import("@/components/PopupAnnouncement").then(m => ({ default: m.PopupAnnouncement }))
);
import { CookieBanner } from "@/components/CookieBanner";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { DemoModeContext } from "@/context/DemoModeContext";
import { PwaUpdater } from "@/components/PwaUpdater";

// LandingPage eager — it IS the first screen, lazy would delay the back-button too
import LandingPage from "./pages/LandingPage.tsx";
import NotFound from "./pages/NotFound.tsx";

// Lazy — only loaded when user navigates there
const Index              = lazy(() => import("./pages/Index.tsx"));
const AdminDashboard     = lazy(() => import("./pages/AdminDashboard.tsx"));
const SuperAdminDashboard = lazy(() => import("./pages/SuperAdminDashboard.tsx"));
const RegisterPage       = lazy(() => import("./pages/RegisterPage.tsx"));
const Impressum          = lazy(() => import("./pages/Impressum.tsx"));
const Datenschutz        = lazy(() => import("./pages/Datenschutz.tsx"));
const PlatformImpressum  = lazy(() => import("./pages/PlatformImpressum.tsx"));
const PlatformDatenschutz = lazy(() => import("./pages/PlatformDatenschutz.tsx"));
const PlatformAgb        = lazy(() => import("./pages/PlatformAgb.tsx"));
const PlatformAbout      = lazy(() => import("./pages/PlatformAbout.tsx"));
const PlatformPricing    = lazy(() => import("./pages/PlatformPricing.tsx"));
const PlatformFaq        = lazy(() => import("./pages/PlatformFaq.tsx"));
const PlatformJobs       = lazy(() => import("./pages/PlatformJobs.tsx"));

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
    </div>
  );
}

const queryClient = new QueryClient();

// Show restaurant app when ?r=slug or ?demo=true is present, otherwise show landing page.
function RootRoute() {
  const [params] = useSearchParams();
  const isDemo = params.get("demo") === "true";
  const hasRestaurant = params.get("r") || isDemo;
  if (!hasRestaurant) return <LandingPage />;
  // Wrap in DemoModeContext so the top-level useRestaurantSettings() call inside
  // Index/ElegantLayout/CafeLayout sees demoMode=true and returns DEFAULT data
  // instead of leaking the logged-in user's restaurant via the cached tenant.
  return (
    <DemoModeContext.Provider value={isDemo}>
      {/* AccentColorProvider must be inside DemoModeContext so it reads
          demo-preset colors instead of the real DB accent when demo=true */}
      <Suspense fallback={null}><AccentColorProvider adminMode={false} /></Suspense>
      <Index demo={isDemo} />
      <Suspense fallback={null}><PopupAnnouncement /></Suspense>
    </DemoModeContext.Provider>
  );
}

function AppProviders({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [params] = useSearchParams();
  const isAdmin = location.pathname.startsWith("/admin") || location.pathname.startsWith("/super-admin");
  const isRestaurant = !!(params.get("r") || params.get("demo") === "true");
  const isPlatformPage = location.pathname.startsWith("/platform") || location.pathname === "/register"
    || location.pathname === "/impressum" || location.pathname === "/datenschutz";
  // Only apply restaurant theming on restaurant pages and admin — not on landing/platform pages
  const isDemo = params.get("demo") === "true";
  const showTheme = isAdmin || (isRestaurant && !isDemo);
  return (
    <>
      {showTheme && <Suspense fallback={null}><AccentColorProvider adminMode={isAdmin} /></Suspense>}
      {!showTheme && !isPlatformPage && !isDemo && <ThemeReset />}
      {children}
    </>
  );
}

// Reset scroll to the top whenever the route (pathname) changes. Without this,
// React Router preserves the previous page's scroll position, so navigating
// (e.g. logging out → "/") can open the new page scrolled down.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function ThemeReset() {
  useEffect(() => {
    document.documentElement.style.removeProperty("--background");
    document.documentElement.style.removeProperty("--card");
    document.documentElement.style.removeProperty("--warm-cream");
    document.documentElement.style.removeProperty("--accent");
    document.documentElement.style.removeProperty("--ring");
    document.documentElement.style.removeProperty("--page-bg");
    document.body.style.backgroundColor = "";
  }, []);
  return null;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <PwaUpdater />
      <BrowserRouter>
        <ScrollToTop />
        <AppProviders>
        <CookieBanner />
        <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<ErrorBoundary><RootRoute /></ErrorBoundary>} />
          <Route path="/admin" element={<ErrorBoundary><AdminDashboard /></ErrorBoundary>} />
          <Route path="/super-admin" element={<ErrorBoundary><SuperAdminDashboard /></ErrorBoundary>} />
          <Route path="/impressum" element={<Impressum />} />
          <Route path="/datenschutz" element={<Datenschutz />} />
          <Route path="/platform/impressum" element={<PlatformImpressum />} />
          <Route path="/platform/datenschutz" element={<PlatformDatenschutz />} />
          <Route path="/platform/agb" element={<PlatformAgb />} />
          <Route path="/platform/about" element={<PlatformAbout />} />
          <Route path="/platform/pricing" element={<PlatformPricing />} />
          <Route path="/platform/faq" element={<PlatformFaq />} />
          <Route path="/platform/jobs" element={<PlatformJobs />} />
          <Route path="/register" element={<ErrorBoundary><RegisterPage /></ErrorBoundary>} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        </AppProviders>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

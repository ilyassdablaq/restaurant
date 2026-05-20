import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useSearchParams, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import Impressum from "./pages/Impressum.tsx";
import Datenschutz from "./pages/Datenschutz.tsx";
import AdminDashboard from "./pages/AdminDashboard.tsx";
import SuperAdminDashboard from "./pages/SuperAdminDashboard.tsx";
import LandingPage from "./pages/LandingPage.tsx";
import PlatformImpressum from "./pages/PlatformImpressum.tsx";
import PlatformDatenschutz from "./pages/PlatformDatenschutz.tsx";
import PlatformAgb from "./pages/PlatformAgb.tsx";
import PlatformAbout from "./pages/PlatformAbout.tsx";
import PlatformPricing from "./pages/PlatformPricing.tsx";
import PlatformFaq from "./pages/PlatformFaq.tsx";
import PlatformJobs from "./pages/PlatformJobs.tsx";
import RegisterPage from "./pages/RegisterPage.tsx";
import NotFound from "./pages/NotFound.tsx";
import { AccentColorProvider } from "@/components/AccentColorProvider";
import { CookieBanner } from "@/components/CookieBanner";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const queryClient = new QueryClient();

// Show restaurant app when ?r=slug or ?demo=true is present, otherwise show landing page.
function RootRoute() {
  const [params] = useSearchParams();
  const isDemo = params.get("demo") === "true";
  const hasRestaurant = params.get("r") || isDemo;
  if (!hasRestaurant) return <LandingPage />;
  return <Index demo={isDemo} />;
}

function AppProviders({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [params] = useSearchParams();
  const isAdmin = location.pathname.startsWith("/admin") || location.pathname.startsWith("/super-admin");
  const isRestaurant = !!(params.get("r") || params.get("demo") === "true");
  const isPlatformPage = location.pathname.startsWith("/platform") || location.pathname === "/register"
    || location.pathname === "/impressum" || location.pathname === "/datenschutz";
  // Only apply restaurant theming on restaurant pages and admin — not on landing/platform pages
  const showTheme = isAdmin || isRestaurant;
  return (
    <>
      {showTheme && <AccentColorProvider adminMode={isAdmin} />}
      {!showTheme && !isPlatformPage && <ThemeReset />}
      {children}
    </>
  );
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
      <BrowserRouter>
        <AppProviders>
        <CookieBanner />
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
        </AppProviders>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

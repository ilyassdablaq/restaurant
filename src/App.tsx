import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useSearchParams } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import IndexArabic from "./pages/IndexArabic.tsx";
import Impressum from "./pages/Impressum.tsx";
import Datenschutz from "./pages/Datenschutz.tsx";
import AdminDashboard from "./pages/AdminDashboard.tsx";
import SuperAdminDashboard from "./pages/SuperAdminDashboard.tsx";
import LandingPage from "./pages/LandingPage.tsx";
import NotFound from "./pages/NotFound.tsx";
import { AccentColorProvider } from "@/components/AccentColorProvider";

const queryClient = new QueryClient();

// Show restaurant app when ?r=slug or ?demo=true is present, otherwise show landing page.
// ?template=arabic switches to the Arabic/Oriental template.
function RootRoute() {
  const [params] = useSearchParams();
  const isDemo = params.get("demo") === "true";
  const template = params.get("template");
  const hasRestaurant = params.get("r") || isDemo;
  if (!hasRestaurant) return <LandingPage />;
  if (template === "arabic") return <IndexArabic demo={isDemo} />;
  return <Index demo={isDemo} />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AccentColorProvider />
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRoute />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/super-admin" element={<SuperAdminDashboard />} />
          <Route path="/impressum" element={<Impressum />} />
          <Route path="/datenschutz" element={<Datenschutz />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

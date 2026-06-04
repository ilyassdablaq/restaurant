import { lazy, Suspense } from "react";
import { useRestaurantSettings, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useSearchParams } from "react-router-dom";

const RestaurantLayout = lazy(() => import("@/components/design-vorlagen/RestaurantLayout").then(m => ({ default: m.RestaurantLayout })));
const CafeLayout       = lazy(() => import("@/components/design-vorlagen/CafeLayout").then(m => ({ default: m.CafeLayout })));
const ElegantLayout    = lazy(() => import("@/components/design-vorlagen/ElegantLayout").then(m => ({ default: m.ElegantLayout })));
const ModernLayout     = lazy(() => import("@/components/design-vorlagen/ModernLayout").then(m => ({ default: m.ModernLayout })));
const BazaarLayout     = lazy(() => import("@/components/design-vorlagen/BazaarLayout").then(m => ({ default: m.BazaarLayout })));
const AsiaLayout       = lazy(() => import("@/components/design-vorlagen/AsiaLayout").then(m => ({ default: m.AsiaLayout })));
const PizzaLayout      = lazy(() => import("@/components/design-vorlagen/PizzaLayout").then(m => ({ default: m.PizzaLayout })));

function TemplateLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
    </div>
  );
}

const Index = ({ demo = false }: { demo?: boolean }) => {
  const s = useRestaurantSettings();
  const [params] = useSearchParams();

  const effectiveTemplate = (demo && params.get("template")) || s.template;

  if (effectiveTemplate === "cafe")       return <Suspense fallback={<TemplateLoader />}><CafeLayout demo={demo} /></Suspense>;
  if (effectiveTemplate === "elegant")    return <Suspense fallback={<TemplateLoader />}><ElegantLayout demo={demo} /></Suspense>;
  if (effectiveTemplate === "modern")     return <Suspense fallback={<TemplateLoader />}><ModernLayout demo={demo} /></Suspense>;
  if (effectiveTemplate === "bazaar")     return <Suspense fallback={<TemplateLoader />}><BazaarLayout demo={demo} /></Suspense>;
  if (effectiveTemplate === "asia")       return <Suspense fallback={<TemplateLoader />}><AsiaLayout demo={demo} /></Suspense>;
  if (effectiveTemplate === "pizza")      return <Suspense fallback={<TemplateLoader />}><PizzaLayout demo={demo} /></Suspense>;

  return <Suspense fallback={<TemplateLoader />}><RestaurantLayout demo={demo} /></Suspense>;
};

export default Index;

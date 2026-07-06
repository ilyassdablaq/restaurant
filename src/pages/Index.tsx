import { lazy, Suspense } from "react";
import { useRestaurantSettings, DemoModeContext } from "@/hooks/useRestaurantSettings";
import { useSearchParams } from "react-router-dom";
import { resolveEffectiveTemplate, templateLayoutKey } from "./Index.logic";

const RestaurantLayout = lazy(() => import("@/components/design-vorlagen/RestaurantLayout").then(m => ({ default: m.RestaurantLayout })));
const CafeLayout       = lazy(() => import("@/components/design-vorlagen/CafeLayout").then(m => ({ default: m.CafeLayout })));
const ElegantLayout    = lazy(() => import("@/components/design-vorlagen/ElegantLayout").then(m => ({ default: m.ElegantLayout })));
const ModernLayout     = lazy(() => import("@/components/design-vorlagen/ModernLayout").then(m => ({ default: m.ModernLayout })));
const BazaarLayout     = lazy(() => import("@/components/design-vorlagen/BazaarLayout").then(m => ({ default: m.BazaarLayout })));
const AsiaLayout       = lazy(() => import("@/components/design-vorlagen/AsiaLayout").then(m => ({ default: m.AsiaLayout })));
const PizzaLayout      = lazy(() => import("@/components/design-vorlagen/PizzaLayout").then(m => ({ default: m.PizzaLayout })));
const DoenerLayout     = lazy(() => import("@/components/design-vorlagen/DoenerLayout").then(m => ({ default: m.DoenerLayout })));

function TemplateLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
    </div>
  );
}

const LAYOUTS = {
  cafe: CafeLayout,
  elegant: ElegantLayout,
  modern: ModernLayout,
  bazaar: BazaarLayout,
  asia: AsiaLayout,
  pizza: PizzaLayout,
  doener: DoenerLayout,
  restaurant: RestaurantLayout,
} as const;

const Index = ({ demo = false }: { demo?: boolean }) => {
  const s = useRestaurantSettings();
  const [params] = useSearchParams();

  const effectiveTemplate = resolveEffectiveTemplate(demo, params.get("template"), s.template);
  const Layout = LAYOUTS[templateLayoutKey(effectiveTemplate) as keyof typeof LAYOUTS];

  return <Suspense fallback={<TemplateLoader />}><Layout demo={demo} /></Suspense>;
};

export default Index;

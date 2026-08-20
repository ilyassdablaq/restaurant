import Seo from "@/components/Seo";
import { useRestaurantSettings } from "@/hooks/useRestaurantSettings";
import { buildRestaurantSeoData } from "@/lib/seo";

/**
 * Renders the public <title>/meta/JSON-LD for a restaurant page from its
 * saved settings (incl. the admin "SEO & GEO" tab). One shared component so
 * every design-vorlagen layout stays in sync — see src/lib/seo.ts for the
 * actual title/description/JSON-LD construction.
 */
export function RestaurantSeo({ path = "/" }: { path?: string }) {
  const s = useRestaurantSettings();
  const data = buildRestaurantSeoData(s);

  return (
    <Seo
      title={data.title}
      description={data.description}
      path={path}
      type="restaurant.menu"
      image={data.image}
      keywords={data.keywords || undefined}
      jsonLd={data.jsonLd}
    />
  );
}

export default RestaurantSeo;

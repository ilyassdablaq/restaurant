import { useState, useEffect } from "react";
import { loadSettings, type RestaurantSettings } from "@/hooks/useRestaurantSettings";
import { Skeleton } from "@/components/ui/skeleton";

export function ExtraTab({ restaurantId }: { restaurantId: string }) {
  const [form, setForm] = useState<RestaurantSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    console.log("[ExtraTab] Loading settings for restaurantId:", restaurantId);
    setIsLoading(true);
    loadSettings(restaurantId)
      .then((s) => {
        console.log("[ExtraTab] Settings loaded:", s);
        setForm(s);
        setIsLoading(false);
      })
      .catch((e) => {
        console.error("[ExtraTab] Settings load error:", e);
        setIsLoading(false);
      });
  }, [restaurantId]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-lg border border-warm-dark/10 bg-white p-4">
            <Skeleton className="h-8 w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (!form) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <p className="text-red-700 text-sm font-semibold">
          Einstellungen konnten nicht geladen werden
        </p>
        <p className="text-red-600 text-xs mt-1">Bitte versuche die Seite neu zu laden.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-warm-dark/15 bg-warm-cream/40 px-4 py-3">
        <p className="text-xs text-warm-dark/60 leading-relaxed">
          Extra Tab — Funktionalität wird noch aufgebaut.
        </p>
      </div>
    </div>
  );
}

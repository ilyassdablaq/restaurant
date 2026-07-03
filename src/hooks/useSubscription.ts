import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/client";

export interface Subscription {
  id: string;
  provider: "stripe" | "paypal";
  provider_subscription_id: string | null;
  status: "active" | "canceled" | "past_due" | "trialing" | "incomplete" | "pending";
  plan: string;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
}

export interface Invoice {
  id: string;
  provider: "stripe" | "paypal";
  amount_cents: number;
  currency: string;
  status: string;
  invoice_pdf_url: string | null;
  invoice_url: string | null;
  period_start: string | null;
  period_end: string | null;
  created_at: string;
}

export interface SubscriptionData {
  plan: "free" | "pro";
  subscription: Subscription | null;
  invoices: Invoice[];
}

async function fetchSubscription(restaurantId?: string | null): Promise<SubscriptionData> {
  if (!supabase) throw new Error("Supabase not configured");

  // POST carries the selected restaurant so owners with several restaurants get
  // the right one's billing (a GET owner-lookup breaks on multiple ownership).
  const { data, error } = await supabase.functions.invoke("get-subscription", {
    body: restaurantId ? { restaurant_id: restaurantId } : {},
  });

  if (error) throw error;
  return data as SubscriptionData;
}

export function useSubscription(restaurantId?: string | null) {
  return useQuery<SubscriptionData, Error>({
    queryKey: ["subscription", restaurantId ?? null],
    queryFn: () => fetchSubscription(restaurantId),
    staleTime: 60_000,
    retry: 1,
  });
}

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

async function fetchSubscription(): Promise<SubscriptionData> {
  if (!supabase) throw new Error("Supabase not configured");

  const { data, error } = await supabase.functions.invoke("get-subscription", {
    method: "GET",
  });

  if (error) throw error;
  return data as SubscriptionData;
}

export function useSubscription() {
  return useQuery<SubscriptionData, Error>({
    queryKey: ["subscription"],
    queryFn: fetchSubscription,
    staleTime: 60_000,
    retry: 1,
  });
}

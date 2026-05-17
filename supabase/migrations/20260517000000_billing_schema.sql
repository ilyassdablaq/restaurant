-- Billing infrastructure: Stripe + PayPal subscription support

-- Maps restaurant → payment-provider customer ID
CREATE TABLE IF NOT EXISTS billing_customers (
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  provider       text NOT NULL CHECK (provider IN ('stripe', 'paypal')),
  provider_customer_id text NOT NULL,
  PRIMARY KEY (restaurant_id, provider)
);

-- One active subscription per restaurant (latest wins on upsert)
CREATE TABLE IF NOT EXISTS subscriptions (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id            uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  provider                 text NOT NULL CHECK (provider IN ('stripe', 'paypal')),
  provider_subscription_id text UNIQUE,
  provider_customer_id     text,
  status                   text NOT NULL DEFAULT 'pending'
                             CHECK (status IN ('active', 'canceled', 'past_due', 'trialing', 'incomplete', 'pending')),
  plan                     text NOT NULL DEFAULT 'pro',
  current_period_start     timestamptz,
  current_period_end       timestamptz,
  cancel_at_period_end     boolean NOT NULL DEFAULT false,
  created_at               timestamptz NOT NULL DEFAULT now(),
  updated_at               timestamptz NOT NULL DEFAULT now()
);

-- Billing history per restaurant
CREATE TABLE IF NOT EXISTS invoices (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id       uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  subscription_id     uuid REFERENCES subscriptions(id) ON DELETE SET NULL,
  provider            text NOT NULL CHECK (provider IN ('stripe', 'paypal')),
  provider_invoice_id text,
  amount_cents        integer NOT NULL,
  currency            text NOT NULL DEFAULT 'eur',
  status              text NOT NULL DEFAULT 'paid'
                        CHECK (status IN ('draft', 'open', 'paid', 'void', 'uncollectible')),
  invoice_pdf_url     text,
  invoice_url         text,
  period_start        timestamptz,
  period_end          timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- Webhook audit log (service-role only)
CREATE TABLE IF NOT EXISTS billing_events (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider          text NOT NULL CHECK (provider IN ('stripe', 'paypal')),
  event_type        text NOT NULL,
  provider_event_id text UNIQUE,
  payload           jsonb,
  processed_at      timestamptz NOT NULL DEFAULT now()
);

-- ── RLS ─────────────────────────────────────────────────────────────────────

ALTER TABLE billing_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices          ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_events    ENABLE ROW LEVEL SECURITY;

-- Restaurant owner reads their own billing data
CREATE POLICY "owner_read_billing_customers" ON billing_customers
  FOR SELECT USING (
    restaurant_id IN (SELECT id FROM restaurants WHERE owner_user_id = auth.uid())
  );

CREATE POLICY "owner_read_subscriptions" ON subscriptions
  FOR SELECT USING (
    restaurant_id IN (SELECT id FROM restaurants WHERE owner_user_id = auth.uid())
  );

CREATE POLICY "owner_read_invoices" ON invoices
  FOR SELECT USING (
    restaurant_id IN (SELECT id FROM restaurants WHERE owner_user_id = auth.uid())
  );

-- billing_events: no direct user access (service role only via edge functions)
CREATE POLICY "no_direct_access_billing_events" ON billing_events
  FOR ALL USING (false);

-- ── Helper: auto-update subscriptions.updated_at ────────────────────────────

CREATE OR REPLACE FUNCTION update_subscription_timestamp()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER subscriptions_updated_at
  BEFORE UPDATE ON subscriptions
  FOR EACH ROW EXECUTE FUNCTION update_subscription_timestamp();

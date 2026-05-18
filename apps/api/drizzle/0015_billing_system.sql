ALTER TABLE "users" ADD COLUMN "stripe_customer_id" varchar(255);
--> statement-breakpoint
CREATE TABLE "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stripe_price_id" varchar(255),
	"name" varchar(50) NOT NULL,
	"slug" varchar(50) NOT NULL,
	"description" varchar(500),
	"price" integer NOT NULL DEFAULT 0,
	"interval" varchar(20) DEFAULT 'month',
	"featured" boolean DEFAULT false,
	"sort_order" integer DEFAULT 0,
	"features" jsonb DEFAULT '[]'::jsonb,
	"limits" jsonb DEFAULT '{}'::jsonb,
	"trial_days" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"plan_id" uuid NOT NULL,
	"stripe_subscription_id" varchar(255),
	"stripe_customer_id" varchar(255),
	"status" varchar(30) NOT NULL DEFAULT 'active',
	"current_period_start" timestamp with time zone,
	"current_period_end" timestamp with time zone,
	"trial_start" timestamp with time zone,
	"trial_end" timestamp with time zone,
	"canceled_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "usage_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"metric" varchar(50) NOT NULL,
	"value" integer NOT NULL DEFAULT 0,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"subscription_id" uuid,
	"stripe_invoice_id" varchar(255),
	"amount" integer NOT NULL,
	"currency" varchar(10) DEFAULT 'usd',
	"status" varchar(30) DEFAULT 'pending',
	"paid_at" timestamp with time zone,
	"period_start" timestamp with time zone,
	"period_end" timestamp with time zone,
	"invoice_url" varchar(1024),
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "usage_records" ADD CONSTRAINT "usage_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions USING btree (user_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_sub ON subscriptions USING btree (stripe_subscription_id);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS idx_usage_user_metric_period ON usage_records USING btree (user_id, metric, period_start, period_end);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON invoices USING btree (user_id, created_at DESC);
--> statement-breakpoint
-- Seed plans
INSERT INTO "plans" ("slug", "name", "description", "price", "interval", "features", "limits", "sort_order", "featured", "trial_days") VALUES
('free', 'Free', 'Get started with basic ecommerce tools', 0, 'month', '["1 store", "50 products", "100 orders/mo", "Basic analytics", "Community support"]'::jsonb, '{"stores": 1, "products": 50, "orders_monthly": 100, "team_members": 0, "storage_mb": 50}'::jsonb, 1, false, 0),
('pro', 'Pro', 'Everything you need to grow your business', 2900, 'month', '["3 stores", "500 products", "1,000 orders/mo", "Advanced analytics", "Abandoned cart recovery", "WhatsApp notifications", "Email support"]'::jsonb, '{"stores": 3, "products": 500, "orders_monthly": 1000, "team_members": 3, "storage_mb": 500}'::jsonb, 2, true, 30),
('business', 'Business', 'Scale with unlimited products & priority support', 9900, 'month', '["10 stores", "Unlimited products", "10,000 orders/mo", "All Pro features", "Custom reports", "API access", "Priority support", "Unlimited team members"]'::jsonb, '{"stores": 10, "products": -1, "orders_monthly": 10000, "team_members": -1, "storage_mb": 5000}'::jsonb, 3, false, 0);

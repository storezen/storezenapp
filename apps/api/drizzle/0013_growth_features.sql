CREATE TABLE "referral_rewards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"influencer_id" uuid,
	"referral_id" uuid,
	"order_id" uuid,
	"type" varchar(30) NOT NULL,
	"value" numeric(12, 2) NOT NULL,
	"status" varchar(20) DEFAULT 'pending',
	"expires_at" timestamp with time zone,
	"issued_at" timestamp with time zone DEFAULT now(),
	"redeemed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "referrals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"influencer_id" uuid NOT NULL,
	"order_id" uuid,
	"ref_code" varchar(100) NOT NULL,
	"visitor_phone" varchar(50),
	"status" varchar(20) DEFAULT 'clicked',
	"reward_type" varchar(50),
	"reward_value" numeric(12, 2),
	"clicked_at" timestamp with time zone DEFAULT now(),
	"converted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "abandoned_carts" ADD COLUMN "customer_email" varchar(255);--> statement-breakpoint
ALTER TABLE "abandoned_carts" ADD COLUMN "reminder_count" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "abandoned_carts" ADD COLUMN "last_channel" varchar(20);--> statement-breakpoint
ALTER TABLE "coupons" ADD COLUMN "rules" jsonb;--> statement-breakpoint
ALTER TABLE "coupons" ADD COLUMN "customer_group" varchar(30) DEFAULT 'all';--> statement-breakpoint
ALTER TABLE "referral_rewards" ADD CONSTRAINT "referral_rewards_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_rewards" ADD CONSTRAINT "referral_rewards_influencer_id_influencers_id_fk" FOREIGN KEY ("influencer_id") REFERENCES "public"."influencers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_rewards" ADD CONSTRAINT "referral_rewards_referral_id_referrals_id_fk" FOREIGN KEY ("referral_id") REFERENCES "public"."referrals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_rewards" ADD CONSTRAINT "referral_rewards_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_influencer_id_influencers_id_fk" FOREIGN KEY ("influencer_id") REFERENCES "public"."influencers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;
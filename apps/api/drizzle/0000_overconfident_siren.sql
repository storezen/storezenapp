CREATE TABLE IF NOT EXISTS "abandoned_carts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"customer_phone" varchar(50),
	"customer_name" varchar(255),
	"customer_email" varchar(255),
	"items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"recovered" boolean DEFAULT false,
	"source" varchar(30) DEFAULT 'web',
	"reminder_sent_at" timestamp with time zone,
	"reminder_count" integer DEFAULT 0,
	"last_channel" varchar(20),
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "customer_phone" varchar(50);

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "customer_name" varchar(255);

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "customer_email" varchar(255);

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "items" jsonb DEFAULT '[]'::jsonb NOT NULL;

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "recovered" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "source" varchar(30) DEFAULT 'web';

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "reminder_sent_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "reminder_count" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "last_channel" varchar(20);

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "analytics_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"event_type" varchar(50) NOT NULL,
	"session_id" varchar(100),
	"product_id" uuid,
	"order_id" uuid,
	"url" varchar(1000),
	"referrer" varchar(500),
	"user_agent" varchar(500),
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "event_type" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "session_id" varchar(100);

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "product_id" uuid;

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "order_id" uuid;

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "url" varchar(1000);

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "referrer" varchar(500);

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "user_agent" varchar(500);

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "metadata" jsonb;

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "bundle_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"bundle_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"quantity" integer DEFAULT 1
);

---> statement-breakpoint

ALTER TABLE "bundle_items" ADD COLUMN IF NOT EXISTS "bundle_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "bundle_items" ADD COLUMN IF NOT EXISTS "product_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "bundle_items" ADD COLUMN IF NOT EXISTS "quantity" integer DEFAULT 1;

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "bundles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"description" text,
	"discount_type" varchar(30) DEFAULT 'percentage',
	"discount_value" numeric(12, 2) NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "bundles" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "bundles" ADD COLUMN IF NOT EXISTS "name" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "bundles" ADD COLUMN IF NOT EXISTS "slug" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "bundles" ADD COLUMN IF NOT EXISTS "description" text;

---> statement-breakpoint

ALTER TABLE "bundles" ADD COLUMN IF NOT EXISTS "discount_type" varchar(30) DEFAULT 'percentage';

---> statement-breakpoint

ALTER TABLE "bundles" ADD COLUMN IF NOT EXISTS "discount_value" numeric(12, 2) NOT NULL;

---> statement-breakpoint

ALTER TABLE "bundles" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "bundles" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cms_block_definitions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid,
	"name" varchar(100) NOT NULL,
	"type" varchar(50) NOT NULL,
	"schema" json,
	"defaults" json,
	"styles" json,
	"source" varchar(20) DEFAULT 'core' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "cms_block_definitions" ADD COLUMN IF NOT EXISTS "store_id" uuid;

---> statement-breakpoint

ALTER TABLE "cms_block_definitions" ADD COLUMN IF NOT EXISTS "name" varchar(100) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_block_definitions" ADD COLUMN IF NOT EXISTS "type" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_block_definitions" ADD COLUMN IF NOT EXISTS "schema" json;

---> statement-breakpoint

ALTER TABLE "cms_block_definitions" ADD COLUMN IF NOT EXISTS "defaults" json;

---> statement-breakpoint

ALTER TABLE "cms_block_definitions" ADD COLUMN IF NOT EXISTS "styles" json;

---> statement-breakpoint

ALTER TABLE "cms_block_definitions" ADD COLUMN IF NOT EXISTS "source" varchar(20) DEFAULT 'core' NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_block_definitions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cms_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"url" varchar(1024) NOT NULL,
	"filename" varchar(255),
	"mime_type" varchar(100),
	"size" integer,
	"width" integer,
	"height" integer,
	"alt" varchar(255),
	"kind" varchar(20) DEFAULT 'image',
	"metadata" json DEFAULT '{}',
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "url" varchar(1024) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "filename" varchar(255);

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "mime_type" varchar(100);

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "size" integer;

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "width" integer;

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "height" integer;

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "alt" varchar(255);

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "kind" varchar(20) DEFAULT 'image';

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "metadata" json DEFAULT '{}';

---> statement-breakpoint

ALTER TABLE "cms_media" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cms_page_blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_id" uuid NOT NULL,
	"definition_id" uuid,
	"block_type" varchar(50) NOT NULL,
	"settings" json,
	"sort_order" integer DEFAULT 0,
	"enabled" boolean DEFAULT true,
	"show_on_desktop" boolean DEFAULT true,
	"show_on_mobile" boolean DEFAULT true,
	"styles" json,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "page_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "definition_id" uuid;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "block_type" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "settings" json;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "enabled" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "show_on_desktop" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "show_on_mobile" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "styles" json;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cms_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"kind" varchar(30) DEFAULT 'custom' NOT NULL,
	"layout" json,
	"publish_at" timestamp with time zone,
	"is_published" boolean DEFAULT false,
	"seo_title" varchar(255),
	"seo_description" text,
	"seo_image" varchar(1024),
	"custom_head" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "title" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "slug" varchar(100) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "kind" varchar(30) DEFAULT 'custom' NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "layout" json;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "publish_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "is_published" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "seo_title" varchar(255);

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "seo_description" text;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "seo_image" varchar(1024);

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "custom_head" text;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cms_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_id" uuid NOT NULL,
	"layout_snapshot" json,
	"type" varchar(20) DEFAULT 'autosave',
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "cms_revisions" ADD COLUMN IF NOT EXISTS "page_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_revisions" ADD COLUMN IF NOT EXISTS "layout_snapshot" json;

---> statement-breakpoint

ALTER TABLE "cms_revisions" ADD COLUMN IF NOT EXISTS "type" varchar(20) DEFAULT 'autosave';

---> statement-breakpoint

ALTER TABLE "cms_revisions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cms_snippets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"content" json,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "cms_snippets" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_snippets" ADD COLUMN IF NOT EXISTS "name" varchar(100) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_snippets" ADD COLUMN IF NOT EXISTS "description" text;

---> statement-breakpoint

ALTER TABLE "cms_snippets" ADD COLUMN IF NOT EXISTS "content" json;

---> statement-breakpoint

ALTER TABLE "cms_snippets" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "cms_snippets" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cms_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"layout" json,
	"scope" varchar(20) DEFAULT 'store',
	"usage_count" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "cms_templates" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_templates" ADD COLUMN IF NOT EXISTS "name" varchar(100) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_templates" ADD COLUMN IF NOT EXISTS "description" text;

---> statement-breakpoint

ALTER TABLE "cms_templates" ADD COLUMN IF NOT EXISTS "layout" json;

---> statement-breakpoint

ALTER TABLE "cms_templates" ADD COLUMN IF NOT EXISTS "scope" varchar(20) DEFAULT 'store';

---> statement-breakpoint

ALTER TABLE "cms_templates" ADD COLUMN IF NOT EXISTS "usage_count" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "cms_templates" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "cms_translations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"resource_type" varchar(30) NOT NULL,
	"resource_id" uuid NOT NULL,
	"locale" varchar(10) NOT NULL,
	"content" json DEFAULT '{}',
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "cms_translations" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_translations" ADD COLUMN IF NOT EXISTS "resource_type" varchar(30) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_translations" ADD COLUMN IF NOT EXISTS "resource_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_translations" ADD COLUMN IF NOT EXISTS "locale" varchar(10) NOT NULL;

---> statement-breakpoint

ALTER TABLE "cms_translations" ADD COLUMN IF NOT EXISTS "content" json DEFAULT '{}';

---> statement-breakpoint

ALTER TABLE "cms_translations" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "cms_translations" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "conversation_state" (
	"id" uuid PRIMARY KEY NOT NULL,
	"phone" varchar(50) NOT NULL,
	"order_id" uuid,
	"waiting_for" varchar(100),
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "conversation_state" ADD COLUMN IF NOT EXISTS "phone" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "conversation_state" ADD COLUMN IF NOT EXISTS "order_id" uuid;

---> statement-breakpoint

ALTER TABLE "conversation_state" ADD COLUMN IF NOT EXISTS "waiting_for" varchar(100);

---> statement-breakpoint

ALTER TABLE "conversation_state" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "coupons" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"code" varchar(100) NOT NULL,
	"type" varchar(50) NOT NULL,
	"value" numeric(12, 2) NOT NULL,
	"min_order" numeric(12, 2) DEFAULT '0',
	"usage_limit" integer,
	"used_count" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"expires_at" timestamp with time zone,
	"rules" jsonb,
	"customer_group" varchar(30) DEFAULT 'all'
);

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "code" varchar(100) NOT NULL;

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "type" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "value" numeric(12, 2) NOT NULL;

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "min_order" numeric(12, 2) DEFAULT '0';

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "usage_limit" integer;

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "used_count" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "rules" jsonb;

---> statement-breakpoint

ALTER TABLE "coupons" ADD COLUMN IF NOT EXISTS "customer_group" varchar(30) DEFAULT 'all';

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "influencers" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"phone" varchar(50),
	"email" varchar(255),
	"ref_code" varchar(100) NOT NULL,
	"commission_percent" numeric(5, 2) DEFAULT '10',
	"total_clicks" integer DEFAULT 0,
	"total_orders" integer DEFAULT 0,
	"total_commission" numeric(12, 2) DEFAULT '0',
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "influencers_ref_code_unique" UNIQUE("ref_code")
);

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "name" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "phone" varchar(50);

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "email" varchar(255);

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "ref_code" varchar(100) NOT NULL;

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "commission_percent" numeric(5, 2) DEFAULT '10';

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "total_clicks" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "total_orders" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "total_commission" numeric(12, 2) DEFAULT '0';

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "influencers" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "inventory_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"reason" varchar(50) NOT NULL,
	"quantity_change" integer NOT NULL,
	"stock_before" integer NOT NULL,
	"stock_after" integer NOT NULL,
	"reference_id" uuid,
	"note" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "product_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "reason" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "quantity_change" integer NOT NULL;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "stock_before" integer NOT NULL;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "stock_after" integer NOT NULL;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "reference_id" uuid;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "note" text;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "created_by" uuid;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "invoices" (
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

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "subscription_id" uuid;

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "stripe_invoice_id" varchar(255);

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "amount" integer NOT NULL;

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "currency" varchar(10) DEFAULT 'usd';

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "status" varchar(30) DEFAULT 'pending';

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "paid_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "period_start" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "period_end" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "invoice_url" varchar(1024);

---> statement-breakpoint

ALTER TABLE "invoices" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "marketing_campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"channel" varchar(32) DEFAULT 'meta' NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"budget" numeric(12, 2) DEFAULT '0',
	"spend" numeric(12, 2) DEFAULT '0',
	"impressions" integer DEFAULT 0,
	"clicks" integer DEFAULT 0,
	"conversions" integer DEFAULT 0,
	"notes" text,
	"start_at" timestamp with time zone,
	"end_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "name" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "channel" varchar(32) DEFAULT 'meta' NOT NULL;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "status" varchar(20) DEFAULT 'draft' NOT NULL;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "budget" numeric(12, 2) DEFAULT '0';

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "spend" numeric(12, 2) DEFAULT '0';

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "impressions" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "clicks" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "conversions" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "notes" text;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "start_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "end_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "notification_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"channel" varchar(20) NOT NULL,
	"event_type" varchar(50) NOT NULL,
	"enabled" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "notification_preferences" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "notification_preferences" ADD COLUMN IF NOT EXISTS "channel" varchar(20) NOT NULL;

---> statement-breakpoint

ALTER TABLE "notification_preferences" ADD COLUMN IF NOT EXISTS "event_type" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "notification_preferences" ADD COLUMN IF NOT EXISTS "enabled" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "notification_preferences" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "notification_queue" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid,
	"channel" varchar(20) NOT NULL,
	"type" varchar(50) NOT NULL,
	"recipient" varchar(255),
	"payload" jsonb,
	"status" varchar(20) DEFAULT 'pending',
	"retry_count" integer DEFAULT 0,
	"max_retries" integer DEFAULT 3,
	"last_error" text,
	"scheduled_at" timestamp with time zone DEFAULT now(),
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "store_id" uuid;

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "channel" varchar(20) NOT NULL;

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "type" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "recipient" varchar(255);

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "payload" jsonb;

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "status" varchar(20) DEFAULT 'pending';

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "retry_count" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "max_retries" integer DEFAULT 3;

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "last_error" text;

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "scheduled_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "processed_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"type" varchar(50) NOT NULL,
	"title" varchar(255) NOT NULL,
	"body" text,
	"data" jsonb,
	"read" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

---> statement-breakpoint

ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "type" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "title" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "body" text;

---> statement-breakpoint

ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "data" jsonb;

---> statement-breakpoint

ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "read" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "order_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"event_type" varchar(50) NOT NULL,
	"previous_status" varchar(50),
	"new_status" varchar(50),
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "order_events" ADD COLUMN IF NOT EXISTS "order_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "order_events" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "order_events" ADD COLUMN IF NOT EXISTS "event_type" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "order_events" ADD COLUMN IF NOT EXISTS "previous_status" varchar(50);

---> statement-breakpoint

ALTER TABLE "order_events" ADD COLUMN IF NOT EXISTS "new_status" varchar(50);

---> statement-breakpoint

ALTER TABLE "order_events" ADD COLUMN IF NOT EXISTS "metadata" jsonb DEFAULT '{}'::jsonb;

---> statement-breakpoint

ALTER TABLE "order_events" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "order_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"previous_status" varchar(50) NOT NULL,
	"next_status" varchar(50) NOT NULL,
	"changed_by" varchar(100),
	"actor_type" varchar(20) DEFAULT 'system',
	"changed_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "order_status_history" ADD COLUMN IF NOT EXISTS "order_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "order_status_history" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "order_status_history" ADD COLUMN IF NOT EXISTS "previous_status" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "order_status_history" ADD COLUMN IF NOT EXISTS "next_status" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "order_status_history" ADD COLUMN IF NOT EXISTS "changed_by" varchar(100);

---> statement-breakpoint

ALTER TABLE "order_status_history" ADD COLUMN IF NOT EXISTS "actor_type" varchar(20) DEFAULT 'system';

---> statement-breakpoint

ALTER TABLE "order_status_history" ADD COLUMN IF NOT EXISTS "changed_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "orders" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"customer_name" varchar(255) NOT NULL,
	"customer_phone" varchar(50) NOT NULL,
	"customer_city" varchar(255) NOT NULL,
	"customer_email" varchar(255),
	"customer_address" text NOT NULL,
	"items" jsonb NOT NULL,
	"subtotal" numeric(12, 2) NOT NULL,
	"delivery_fee" numeric(12, 2) DEFAULT '0',
	"discount" numeric(12, 2) DEFAULT '0',
	"total" numeric(12, 2) NOT NULL,
	"payment_method" varchar(50) DEFAULT 'cod',
	"payment_status" varchar(50) DEFAULT 'pending',
	"order_status" varchar(50) DEFAULT 'new',
	"coupon_code" varchar(100),
	"ref_code" varchar(100),
	"tracking_number" varchar(255),
	"courier" varchar(255),
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "customer_name" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "customer_phone" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "customer_city" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "customer_email" varchar(255);

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "customer_address" text NOT NULL;

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "items" jsonb NOT NULL;

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "subtotal" numeric(12, 2) NOT NULL;

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "delivery_fee" numeric(12, 2) DEFAULT '0';

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "discount" numeric(12, 2) DEFAULT '0';

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "total" numeric(12, 2) NOT NULL;

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "payment_method" varchar(50) DEFAULT 'cod';

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "payment_status" varchar(50) DEFAULT 'pending';

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "order_status" varchar(50) DEFAULT 'new';

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "coupon_code" varchar(100);

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "ref_code" varchar(100);

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "tracking_number" varchar(255);

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "courier" varchar(255);

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "notes" text;

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(255) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "password_reset_tokens" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "password_reset_tokens" ADD COLUMN IF NOT EXISTS "token_hash" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "password_reset_tokens" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone NOT NULL;

---> statement-breakpoint

ALTER TABLE "password_reset_tokens" ADD COLUMN IF NOT EXISTS "used" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "password_reset_tokens" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stripe_price_id" varchar(255),
	"name" varchar(50) NOT NULL,
	"slug" varchar(50) NOT NULL,
	"description" varchar(500),
	"price" integer DEFAULT 0 NOT NULL,
	"interval" varchar(20) DEFAULT 'month',
	"featured" boolean DEFAULT false,
	"sort_order" integer DEFAULT 0,
	"features" jsonb DEFAULT '[]'::jsonb,
	"limits" jsonb DEFAULT '{}'::jsonb,
	"trial_days" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "plans_slug_unique" UNIQUE("slug")
);

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "stripe_price_id" varchar(255);

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "name" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "slug" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "description" varchar(500);

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "price" integer DEFAULT 0 NOT NULL;

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "interval" varchar(20) DEFAULT 'month';

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "featured" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "features" jsonb DEFAULT '[]'::jsonb;

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "limits" jsonb DEFAULT '{}'::jsonb;

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "trial_days" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "plans" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "platform_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"maintenance_mode" boolean DEFAULT false,
	"settings" jsonb DEFAULT '{}'::jsonb,
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "platform_settings" ADD COLUMN IF NOT EXISTS "maintenance_mode" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "platform_settings" ADD COLUMN IF NOT EXISTS "settings" jsonb DEFAULT '{}'::jsonb;

---> statement-breakpoint

ALTER TABLE "platform_settings" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "products" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"description" text,
	"price" numeric(12, 2) NOT NULL,
	"sale_price" numeric(12, 2),
	"cost_price" numeric(12, 2),
	"stock" integer DEFAULT 0,
	"low_stock_threshold" integer DEFAULT 5,
	"images" jsonb DEFAULT '[]'::jsonb,
	"variants" jsonb DEFAULT '{}'::jsonb,
	"urdu_description" text,
	"tiktok_caption" text,
	"whatsapp_text" text,
	"meta_title" varchar(255),
	"meta_desc" text,
	"category" varchar(255),
	"tags" jsonb DEFAULT '[]'::jsonb,
	"is_active" boolean DEFAULT true,
	"is_featured" boolean DEFAULT false,
	"is_draft" boolean DEFAULT false,
	"vendor" varchar(255),
	"product_type" varchar(255),
	"sku" varchar(120),
	"barcode" varchar(120),
	"track_inventory" boolean DEFAULT true,
	"sort_order" integer DEFAULT 0,
	"publish_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "name" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "slug" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "description" text;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "price" numeric(12, 2) NOT NULL;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "sale_price" numeric(12, 2);

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "cost_price" numeric(12, 2);

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "stock" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "low_stock_threshold" integer DEFAULT 5;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "images" jsonb DEFAULT '[]'::jsonb;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "variants" jsonb DEFAULT '{}'::jsonb;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "urdu_description" text;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "tiktok_caption" text;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "whatsapp_text" text;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "meta_title" varchar(255);

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "meta_desc" text;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "category" varchar(255);

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "tags" jsonb DEFAULT '[]'::jsonb;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "is_featured" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "is_draft" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "vendor" varchar(255);

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "product_type" varchar(255);

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "sku" varchar(120);

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "barcode" varchar(120);

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "track_inventory" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "publish_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "referral_rewards" (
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

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "influencer_id" uuid;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "referral_id" uuid;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "order_id" uuid;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "type" varchar(30) NOT NULL;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "value" numeric(12, 2) NOT NULL;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "status" varchar(20) DEFAULT 'pending';

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "issued_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD COLUMN IF NOT EXISTS "redeemed_at" timestamp with time zone;

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "referrals" (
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

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "influencer_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "order_id" uuid;

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "ref_code" varchar(100) NOT NULL;

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "visitor_phone" varchar(50);

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "status" varchar(20) DEFAULT 'clicked';

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "reward_type" varchar(50);

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "reward_value" numeric(12, 2);

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "clicked_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "converted_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "referrals" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "refresh_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" varchar(255) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "refresh_tokens" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "refresh_tokens" ADD COLUMN IF NOT EXISTS "token_hash" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "refresh_tokens" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone NOT NULL;

---> statement-breakpoint

ALTER TABLE "refresh_tokens" ADD COLUMN IF NOT EXISTS "revoked" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "refresh_tokens" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "reviews" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"customer_name" varchar(255) NOT NULL,
	"rating" integer NOT NULL,
	"comment" text,
	"images" jsonb DEFAULT '[]'::jsonb,
	"is_approved" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "product_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "customer_name" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "rating" integer NOT NULL;

---> statement-breakpoint

ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "comment" text;

---> statement-breakpoint

ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "images" jsonb DEFAULT '[]'::jsonb;

---> statement-breakpoint

ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "is_approved" boolean DEFAULT false;

---> statement-breakpoint

ALTER TABLE "reviews" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "shipments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"courier" varchar(255) NOT NULL,
	"tracking_number" varchar(255),
	"booking_id" varchar(255),
	"status" varchar(100) DEFAULT 'booked',
	"raw_status" jsonb,
	"booked_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "order_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "courier" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "tracking_number" varchar(255);

---> statement-breakpoint

ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "booking_id" varchar(255);

---> statement-breakpoint

ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "status" varchar(100) DEFAULT 'booked';

---> statement-breakpoint

ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "raw_status" jsonb;

---> statement-breakpoint

ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "booked_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "shipments" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "stock_reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"session_id" varchar(255) NOT NULL,
	"quantity" integer NOT NULL,
	"reserved_at" timestamp with time zone DEFAULT now(),
	"expires_at" timestamp with time zone NOT NULL,
	"status" varchar(20) DEFAULT 'pending'
);

---> statement-breakpoint

ALTER TABLE "stock_reservations" ADD COLUMN IF NOT EXISTS "product_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "stock_reservations" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "stock_reservations" ADD COLUMN IF NOT EXISTS "session_id" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "stock_reservations" ADD COLUMN IF NOT EXISTS "quantity" integer NOT NULL;

---> statement-breakpoint

ALTER TABLE "stock_reservations" ADD COLUMN IF NOT EXISTS "reserved_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "stock_reservations" ADD COLUMN IF NOT EXISTS "expires_at" timestamp with time zone NOT NULL;

---> statement-breakpoint

ALTER TABLE "stock_reservations" ADD COLUMN IF NOT EXISTS "status" varchar(20) DEFAULT 'pending';

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "store_analytics_daily" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"day" varchar(10) NOT NULL,
	"sessions" integer DEFAULT 0,
	"product_views" integer DEFAULT 0,
	"add_to_carts" integer DEFAULT 0,
	"checkouts" integer DEFAULT 0,
	"orders_placed" integer DEFAULT 0,
	"revenue" numeric(14, 2) DEFAULT '0',
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD COLUMN IF NOT EXISTS "day" varchar(10) NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD COLUMN IF NOT EXISTS "sessions" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD COLUMN IF NOT EXISTS "product_views" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD COLUMN IF NOT EXISTS "add_to_carts" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD COLUMN IF NOT EXISTS "checkouts" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD COLUMN IF NOT EXISTS "orders_placed" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD COLUMN IF NOT EXISTS "revenue" numeric(14, 2) DEFAULT '0';

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "store_collection_products" (
	"collection_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"sort_order" integer DEFAULT 0,
	CONSTRAINT "store_collection_products_collection_id_product_id_pk" PRIMARY KEY("collection_id","product_id")
);

---> statement-breakpoint

ALTER TABLE "store_collection_products" ADD COLUMN IF NOT EXISTS "collection_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_collection_products" ADD COLUMN IF NOT EXISTS "product_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_collection_products" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0;

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "store_collection_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"collection_id" uuid NOT NULL,
	"field" varchar(50) NOT NULL,
	"operator" varchar(20) NOT NULL,
	"value" text NOT NULL
);

---> statement-breakpoint

ALTER TABLE "store_collection_rules" ADD COLUMN IF NOT EXISTS "collection_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_collection_rules" ADD COLUMN IF NOT EXISTS "field" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_collection_rules" ADD COLUMN IF NOT EXISTS "operator" varchar(20) NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_collection_rules" ADD COLUMN IF NOT EXISTS "value" text NOT NULL;

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "store_collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"store_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"description" text,
	"image" varchar(1024),
	"sort_order" integer DEFAULT 0,
	"max_products" integer,
	"is_active" boolean DEFAULT true,
	"collection_kind" varchar(20) DEFAULT 'manual' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "name" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "slug" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "description" text;

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "image" varchar(1024);

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "sort_order" integer DEFAULT 0;

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "max_products" integer;

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "collection_kind" varchar(20) DEFAULT 'manual' NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_collections" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "store_pages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"home_blocks" jsonb DEFAULT '[]'::jsonb,
	"updated_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "store_pages_store_id_unique" UNIQUE("store_id")
);

---> statement-breakpoint

ALTER TABLE "store_pages" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_pages" ADD COLUMN IF NOT EXISTS "home_blocks" jsonb DEFAULT '[]'::jsonb;

---> statement-breakpoint

ALTER TABLE "store_pages" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "store_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"store_id" uuid NOT NULL,
	"role" varchar(20) DEFAULT 'viewer' NOT NULL,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"permissions" jsonb DEFAULT '[]'::jsonb,
	"invitation_token" varchar(255),
	"invited_at" timestamp with time zone,
	"joined_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "store_users" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_users" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_users" ADD COLUMN IF NOT EXISTS "role" varchar(20) DEFAULT 'viewer' NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_users" ADD COLUMN IF NOT EXISTS "status" varchar(20) DEFAULT 'active' NOT NULL;

---> statement-breakpoint

ALTER TABLE "store_users" ADD COLUMN IF NOT EXISTS "permissions" jsonb DEFAULT '[]'::jsonb;

---> statement-breakpoint

ALTER TABLE "store_users" ADD COLUMN IF NOT EXISTS "invitation_token" varchar(255);

---> statement-breakpoint

ALTER TABLE "store_users" ADD COLUMN IF NOT EXISTS "invited_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "store_users" ADD COLUMN IF NOT EXISTS "joined_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "store_users" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "stores" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(255) NOT NULL,
	"logo" varchar(1024),
	"theme" varchar(100) DEFAULT 'minimal',
	"theme_colors" jsonb DEFAULT '{}'::jsonb,
	"tiktok_pixel" varchar(255),
	"meta_pixel" varchar(255),
	"whatsapp_number" varchar(50),
	"whatsapp_provider" varchar(100) DEFAULT 'ultramsg',
	"whatsapp_api_key" varchar(1024),
	"whatsapp_instance" varchar(255),
	"delivery_settings" jsonb DEFAULT '{}'::jsonb,
	"payment_methods" jsonb DEFAULT '{}'::jsonb,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "stores_slug_unique" UNIQUE("slug")
);

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "name" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "slug" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "logo" varchar(1024);

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "theme" varchar(100) DEFAULT 'minimal';

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "theme_colors" jsonb DEFAULT '{}'::jsonb;

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "tiktok_pixel" varchar(255);

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "meta_pixel" varchar(255);

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "whatsapp_number" varchar(50);

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "whatsapp_provider" varchar(100) DEFAULT 'ultramsg';

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "whatsapp_api_key" varchar(1024);

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "whatsapp_instance" varchar(255);

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "delivery_settings" jsonb DEFAULT '{}'::jsonb;

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "payment_methods" jsonb DEFAULT '{}'::jsonb;

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "stores" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"plan_id" uuid NOT NULL,
	"stripe_subscription_id" varchar(255),
	"stripe_customer_id" varchar(255),
	"status" varchar(30) DEFAULT 'active' NOT NULL,
	"current_period_start" timestamp with time zone,
	"current_period_end" timestamp with time zone,
	"trial_start" timestamp with time zone,
	"trial_end" timestamp with time zone,
	"canceled_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "plan_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "stripe_subscription_id" varchar(255);

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "stripe_customer_id" varchar(255);

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "status" varchar(30) DEFAULT 'active' NOT NULL;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "current_period_start" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "current_period_end" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "trial_start" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "trial_end" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "canceled_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "ended_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "usage_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"metric" varchar(50) NOT NULL,
	"value" integer DEFAULT 0 NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "usage_records" ADD COLUMN IF NOT EXISTS "user_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "usage_records" ADD COLUMN IF NOT EXISTS "metric" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "usage_records" ADD COLUMN IF NOT EXISTS "value" integer DEFAULT 0 NOT NULL;

---> statement-breakpoint

ALTER TABLE "usage_records" ADD COLUMN IF NOT EXISTS "period_start" timestamp with time zone NOT NULL;

---> statement-breakpoint

ALTER TABLE "usage_records" ADD COLUMN IF NOT EXISTS "period_end" timestamp with time zone NOT NULL;

---> statement-breakpoint

ALTER TABLE "usage_records" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"email" varchar(255) NOT NULL,
	"password" varchar(255) NOT NULL,
	"plan" varchar(50) DEFAULT 'free',
	"stripe_customer_id" varchar(255),
	"email_verified" boolean,
	"email_verification_token" varchar(255),
	"email_verification_expires_at" timestamp with time zone,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "name" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password" varchar(255) NOT NULL;

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "plan" varchar(50) DEFAULT 'free';

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "stripe_customer_id" varchar(255);

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email_verified" boolean;

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email_verification_token" varchar(255);

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email_verification_expires_at" timestamp with time zone;

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "is_active" boolean DEFAULT true;

---> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

CREATE TABLE IF NOT EXISTS "whatsapp_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"store_id" uuid NOT NULL,
	"order_id" uuid,
	"phone" varchar(50) NOT NULL,
	"message" text NOT NULL,
	"status" varchar(50) DEFAULT 'sent',
	"sent_at" timestamp with time zone DEFAULT now()
);

---> statement-breakpoint

ALTER TABLE "whatsapp_logs" ADD COLUMN IF NOT EXISTS "store_id" uuid NOT NULL;

---> statement-breakpoint

ALTER TABLE "whatsapp_logs" ADD COLUMN IF NOT EXISTS "order_id" uuid;

---> statement-breakpoint

ALTER TABLE "whatsapp_logs" ADD COLUMN IF NOT EXISTS "phone" varchar(50) NOT NULL;

---> statement-breakpoint

ALTER TABLE "whatsapp_logs" ADD COLUMN IF NOT EXISTS "message" text NOT NULL;

---> statement-breakpoint

ALTER TABLE "whatsapp_logs" ADD COLUMN IF NOT EXISTS "status" varchar(50) DEFAULT 'sent';

---> statement-breakpoint

ALTER TABLE "whatsapp_logs" ADD COLUMN IF NOT EXISTS "sent_at" timestamp with time zone DEFAULT now();

---> statement-breakpoint

ALTER TABLE "abandoned_carts" ADD CONSTRAINT "abandoned_carts_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "bundle_items" ADD CONSTRAINT "bundle_items_bundle_id_bundles_id_fk" FOREIGN KEY ("bundle_id") REFERENCES "public"."bundles"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "bundle_items" ADD CONSTRAINT "bundle_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "bundles" ADD CONSTRAINT "bundles_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "cms_block_definitions" ADD CONSTRAINT "cms_block_definitions_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "cms_media" ADD CONSTRAINT "cms_media_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD CONSTRAINT "cms_page_blocks_page_id_cms_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."cms_pages"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "cms_page_blocks" ADD CONSTRAINT "cms_page_blocks_definition_id_cms_block_definitions_id_fk" FOREIGN KEY ("definition_id") REFERENCES "public"."cms_block_definitions"("id") ON DELETE set null ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "cms_pages" ADD CONSTRAINT "cms_pages_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "cms_revisions" ADD CONSTRAINT "cms_revisions_page_id_cms_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."cms_pages"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "cms_snippets" ADD CONSTRAINT "cms_snippets_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "cms_templates" ADD CONSTRAINT "cms_templates_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "cms_translations" ADD CONSTRAINT "cms_translations_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "coupons" ADD CONSTRAINT "coupons_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "influencers" ADD CONSTRAINT "influencers_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD CONSTRAINT "inventory_history_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD CONSTRAINT "inventory_history_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "inventory_history" ADD CONSTRAINT "inventory_history_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "invoices" ADD CONSTRAINT "invoices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "invoices" ADD CONSTRAINT "invoices_subscription_id_subscriptions_id_fk" FOREIGN KEY ("subscription_id") REFERENCES "public"."subscriptions"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "marketing_campaigns" ADD CONSTRAINT "marketing_campaigns_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "notification_queue" ADD CONSTRAINT "notification_queue_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE set null ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "notifications" ADD CONSTRAINT "notifications_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "order_events" ADD CONSTRAINT "order_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "order_events" ADD CONSTRAINT "order_events_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "orders" ADD CONSTRAINT "orders_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "products" ADD CONSTRAINT "products_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD CONSTRAINT "referral_rewards_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD CONSTRAINT "referral_rewards_influencer_id_influencers_id_fk" FOREIGN KEY ("influencer_id") REFERENCES "public"."influencers"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD CONSTRAINT "referral_rewards_referral_id_referrals_id_fk" FOREIGN KEY ("referral_id") REFERENCES "public"."referrals"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "referral_rewards" ADD CONSTRAINT "referral_rewards_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "referrals" ADD CONSTRAINT "referrals_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "referrals" ADD CONSTRAINT "referrals_influencer_id_influencers_id_fk" FOREIGN KEY ("influencer_id") REFERENCES "public"."influencers"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "referrals" ADD CONSTRAINT "referrals_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "reviews" ADD CONSTRAINT "reviews_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "shipments" ADD CONSTRAINT "shipments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "shipments" ADD CONSTRAINT "shipments_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "stock_reservations" ADD CONSTRAINT "stock_reservations_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "stock_reservations" ADD CONSTRAINT "stock_reservations_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "store_analytics_daily" ADD CONSTRAINT "store_analytics_daily_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "store_collection_products" ADD CONSTRAINT "store_collection_products_collection_id_store_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."store_collections"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "store_collection_products" ADD CONSTRAINT "store_collection_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "store_collection_rules" ADD CONSTRAINT "store_collection_rules_collection_id_store_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."store_collections"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "store_collections" ADD CONSTRAINT "store_collections_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "store_pages" ADD CONSTRAINT "store_pages_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "store_users" ADD CONSTRAINT "store_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "store_users" ADD CONSTRAINT "store_users_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "stores" ADD CONSTRAINT "stores_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "usage_records" ADD CONSTRAINT "usage_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;

---> statement-breakpoint

ALTER TABLE "whatsapp_logs" ADD CONSTRAINT "whatsapp_logs_store_id_stores_id_fk" FOREIGN KEY ("store_id") REFERENCES "public"."stores"("id") ON DELETE no action ON UPDATE no action;

---> statement-breakpoint

CREATE INDEX "analytics_events_store_day_idx" ON "analytics_events" USING btree ("store_id","created_at");

---> statement-breakpoint

CREATE INDEX "analytics_events_type_idx" ON "analytics_events" USING btree ("store_id","event_type");

---> statement-breakpoint

CREATE INDEX "cms_block_def_store_idx" ON "cms_block_definitions" USING btree ("store_id");

---> statement-breakpoint

CREATE UNIQUE INDEX "cms_block_def_name_store_uniq" ON "cms_block_definitions" USING btree ("name","store_id");

---> statement-breakpoint

CREATE INDEX "cms_media_store_idx" ON "cms_media" USING btree ("store_id");

---> statement-breakpoint

CREATE INDEX "cms_page_blocks_page_idx" ON "cms_page_blocks" USING btree ("page_id");

---> statement-breakpoint

CREATE INDEX "cms_pages_store_idx" ON "cms_pages" USING btree ("store_id");

---> statement-breakpoint

CREATE UNIQUE INDEX "cms_pages_slug_store_uniq" ON "cms_pages" USING btree ("store_id","slug");

---> statement-breakpoint

CREATE INDEX "cms_revisions_page_idx" ON "cms_revisions" USING btree ("page_id");

---> statement-breakpoint

CREATE INDEX "cms_snippets_store_idx" ON "cms_snippets" USING btree ("store_id");

---> statement-breakpoint

CREATE UNIQUE INDEX "cms_snippets_name_store_uniq" ON "cms_snippets" USING btree ("store_id","name");

---> statement-breakpoint

CREATE INDEX "cms_templates_store_idx" ON "cms_templates" USING btree ("store_id");

---> statement-breakpoint

CREATE UNIQUE INDEX "cms_templates_name_store_uniq" ON "cms_templates" USING btree ("store_id","name");

---> statement-breakpoint

CREATE INDEX "cms_translations_store_idx" ON "cms_translations" USING btree ("store_id");

---> statement-breakpoint

CREATE INDEX "cms_translations_resource_idx" ON "cms_translations" USING btree ("resource_type","resource_id");

---> statement-breakpoint

CREATE UNIQUE INDEX "cms_translations_uniq" ON "cms_translations" USING btree ("store_id","resource_type","resource_id","locale");

---> statement-breakpoint

CREATE UNIQUE INDEX "store_analytics_daily_store_id_day" ON "store_analytics_daily" USING btree ("store_id","day");

---> statement-breakpoint

CREATE UNIQUE INDEX "store_collections_store_slug_uniq" ON "store_collections" USING btree ("store_id","slug");

---> statement-breakpoint

CREATE UNIQUE INDEX "usage_user_metric_period_idx" ON "usage_records" USING btree ("user_id","metric","period_start","period_end");
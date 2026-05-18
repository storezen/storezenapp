ALTER TABLE "orders" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now();
--> statement-breakpoint
ALTER TABLE "order_status_history" ADD COLUMN "changed_by" varchar(100);
--> statement-breakpoint
ALTER TABLE "order_status_history" ADD COLUMN "actor_type" varchar(20) DEFAULT 'system';

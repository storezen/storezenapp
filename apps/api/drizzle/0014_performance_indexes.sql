-- Indexes for orders table (most frequent queries: store_id + order_status + created_at)
CREATE INDEX IF NOT EXISTS idx_orders_store_id ON orders USING btree (store_id);
CREATE INDEX IF NOT EXISTS idx_orders_store_status_created ON orders USING btree (store_id, order_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_store_created ON orders USING btree (store_id, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON orders USING btree (customer_phone);
--> statement-breakpoint
-- Indexes for products table (storefront + admin listing)
CREATE INDEX IF NOT EXISTS idx_products_store_id ON products USING btree (store_id);
CREATE INDEX IF NOT EXISTS idx_products_store_created ON products USING btree (store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_store_slug ON products USING btree (store_id, slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON products USING btree (store_id, category);
CREATE INDEX IF NOT EXISTS idx_products_active_draft ON products USING btree (store_id, is_active, is_draft, publish_at) WHERE is_active = true AND (is_draft = false OR is_draft IS NULL);
--> statement-breakpoint
-- Indexes for abandoned_carts table (reminder + escalation queries)
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_reminder ON abandoned_carts USING btree (recovered, reminder_sent_at, created_at DESC) WHERE recovered = false;
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_escalation ON abandoned_carts USING btree (recovered, reminder_count, reminder_sent_at) WHERE recovered = false;
CREATE INDEX IF NOT EXISTS idx_abandoned_carts_store ON abandoned_carts USING btree (store_id, created_at DESC);
--> statement-breakpoint
-- Indexes for notifications table (store-level listing + unread count)
CREATE INDEX IF NOT EXISTS idx_notifications_store_created ON notifications USING btree (store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications USING btree (store_id, read) WHERE read = false;
--> statement-breakpoint
-- Indexes for order_events table (timeline queries)
CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON order_events USING btree (order_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_order_events_store_id ON order_events USING btree (store_id, created_at DESC);
--> statement-breakpoint
-- Indexes for referral_rewards table (influencer reward listing)
CREATE INDEX IF NOT EXISTS idx_referral_rewards_influencer ON referral_rewards USING btree (influencer_id, issued_at);
CREATE INDEX IF NOT EXISTS idx_referral_rewards_status ON referral_rewards USING btree (store_id, status);
--> statement-breakpoint
-- Indexes for coupons table (code lookup)
CREATE INDEX IF NOT EXISTS idx_coupons_store_code ON coupons USING btree (store_id, code);
--> statement-breakpoint
-- Indexes for referrals table
CREATE INDEX IF NOT EXISTS idx_referrals_store_status ON referrals USING btree (store_id, status);
CREATE INDEX IF NOT EXISTS idx_referrals_order_id ON referrals USING btree (order_id);
CREATE INDEX IF NOT EXISTS idx_referrals_ref_code ON referrals USING btree (store_id, ref_code);
--> statement-breakpoint
-- Indexes for order_status_history table
CREATE INDEX IF NOT EXISTS idx_osh_order_id ON order_status_history USING btree (order_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_osh_store_id ON order_status_history USING btree (store_id);
--> statement-breakpoint
-- Indexes for conversation_state table (WhatsApp automation lookups)
CREATE INDEX IF NOT EXISTS idx_cs_store_phone ON conversation_state USING btree (store_id, phone);
CREATE INDEX IF NOT EXISTS idx_cs_phone_waiting ON conversation_state USING btree (phone, waiting_for) WHERE waiting_for IS NOT NULL;
--> statement-breakpoint
-- Indexes for notification_queue table (queue worker queries)
CREATE INDEX IF NOT EXISTS idx_nq_status ON notification_queue USING btree (status, retry_count, max_retries);
--> statement-breakpoint
-- Indexes for reviews table
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews USING btree (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_store_id ON reviews USING btree (store_id);
--> statement-breakpoint
-- Indexes for influencers table
CREATE INDEX IF NOT EXISTS idx_influencers_store_id ON influencers USING btree (store_id);
--> statement-breakpoint
-- Indexes for whatsapp_logs table
CREATE INDEX IF NOT EXISTS idx_whatsapp_logs_store_id ON whatsapp_logs USING btree (store_id, created_at DESC);
--> statement-breakpoint
-- Indexes for shipments table
CREATE INDEX IF NOT EXISTS idx_shipments_order_id ON shipments USING btree (order_id);
CREATE INDEX IF NOT EXISTS idx_shipments_store_id ON shipments USING btree (store_id);
--> statement-breakpoint
-- Indexes for store_users table
CREATE INDEX IF NOT EXISTS idx_store_users_store_id ON store_users USING btree (store_id);
CREATE INDEX IF NOT EXISTS idx_store_users_user_id ON store_users USING btree (user_id);

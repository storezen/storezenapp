import Stripe from "stripe";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, pool, plansTable, subscriptionsTable, invoicesTable, usersTable, webhookEventsTable } from "../db";
import { logger } from "../lib/logger";

const stripeSecret = process.env.STRIPE_SECRET_KEY;
function getStripe(): Stripe {
  if (!stripeSecret) throw new Error("STRIPE_SECRET_KEY not configured");
  return new Stripe(stripeSecret, { typescript: true });
}

type StripeSub = Awaited<ReturnType<typeof getStripe>["subscriptions"]["retrieve"]>;
type StripeInvoice = Awaited<ReturnType<typeof getStripe>["invoices"]["retrieve"]>;

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

// ---------- Plans ----------

export async function getPlans() {
  return db
    .select()
    .from(plansTable)
    .where(eq(plansTable.isActive, true))
    .orderBy(asc(plansTable.sortOrder));
}

export async function getPlanBySlug(slug: string) {
  const [plan] = await db
    .select()
    .from(plansTable)
    .where(and(eq(plansTable.slug, slug), eq(plansTable.isActive, true)))
    .limit(1);
  return plan ?? null;
}

// ---------- Subscription ----------

export async function getUserSubscription(userId: string) {
  const [sub] = await db
    .select({
      subscription: subscriptionsTable,
      plan: plansTable,
    })
    .from(subscriptionsTable)
    .innerJoin(plansTable, eq(subscriptionsTable.planId, plansTable.id))
    .where(
      and(
        eq(subscriptionsTable.userId, userId),
        sql`${subscriptionsTable.status} in ('active', 'trialing', 'past_due')`,
      ),
    )
    .limit(1);
  return sub ?? null;
}

export async function getOrCreateFreeSubscription(userId: string) {
  const existing = await getUserSubscription(userId);
  if (existing) return existing;

  const [freePlan] = await db
    .select()
    .from(plansTable)
    .where(and(eq(plansTable.slug, "free"), eq(plansTable.isActive, true)))
    .limit(1);
  if (!freePlan) throw new Error("Free plan not found");

  await pool.query(
    `INSERT INTO subscriptions (user_id, plan_id, status, current_period_start, current_period_end) VALUES ($1, $2, $3, $4, now() + interval '100 years') RETURNING *`,
    [userId, freePlan.id, "active", new Date()]
  );

  const [sub] = await db
    .select({ subscription: subscriptionsTable, plan: plansTable })
    .from(subscriptionsTable)
    .innerJoin(plansTable, eq(subscriptionsTable.planId, plansTable.id))
    .where(eq(subscriptionsTable.userId, userId))
    .limit(1);
  return sub!;
}

// ---------- Stripe Customer ----------

export async function createStripeCustomer(user: { id: string; name: string | null; email: string }) {
  if (!stripeSecret) return null;
  try {
    const stripe = getStripe();
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.name ?? undefined,
      metadata: { userId: user.id },
    });
    await pool.query(
      `UPDATE users SET stripe_customer_id = $1 WHERE id = $2 RETURNING *`,
      [customer.id, user.id]
    );
    return customer;
  } catch (error) {
    logger.error({ err: error, userId: user.id }, "[Billing] Failed to create Stripe customer");
    return null;
  }
}

// ---------- Checkout ----------

export async function createCheckoutSession(userId: string, planSlug: string, metadata?: Record<string, string>) {
  const plan = await getPlanBySlug(planSlug);
  if (!plan) throw new Error("Plan not found");
  if (!plan.stripePriceId) throw new Error("Plan has no Stripe price configured");
  if (!stripeSecret) throw new Error("Stripe not configured");

  const [user] = await db
    .select({ id: usersTable.id, stripeCustomerId: usersTable.stripeCustomerId, email: usersTable.email })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  if (!user) throw new Error("User not found");

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    customer: user.stripeCustomerId ?? undefined,
    customer_email: user.stripeCustomerId ? undefined : user.email,
    mode: "subscription",
    line_items: [{ price: plan.stripePriceId, quantity: 1 }],
    subscription_data: {
      trial_period_days: plan.trialDays || undefined,
      metadata: { userId, planSlug },
    },
    metadata: { userId, planSlug, ...metadata },
    success_url: `${process.env.FRONTEND_URL}/account/billing?success=true`,
    cancel_url: `${process.env.FRONTEND_URL}/account/billing?canceled=true`,
  });

  return { url: session.url, sessionId: session.id };
}

// ---------- Customer Portal ----------

export async function createPortalSession(userId: string) {
  if (!stripeSecret) throw new Error("Stripe not configured");

  const stripe = getStripe();
  const [user] = await db
    .select({ stripeCustomerId: usersTable.stripeCustomerId })
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);
  if (!user?.stripeCustomerId) throw new Error("No Stripe customer found");

  const session = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${process.env.FRONTEND_URL}/account/billing`,
  });

  return { url: session.url };
}

// ---------- Cancel ----------

export async function cancelSubscription(userId: string) {
  const sub = await getUserSubscription(userId);
  if (!sub) throw new Error("No active subscription");
  if (sub.subscription.status === "trialing" || sub.plan.slug === "free") {
    throw new Error("Cannot cancel trial or free plan");
  }
  if (!sub.subscription.stripeSubscriptionId || !stripeSecret) {
    throw new Error("Stripe subscription not found");
  }

  const stripe = getStripe();
  await stripe.subscriptions.update(sub.subscription.stripeSubscriptionId, {
    cancel_at_period_end: true,
  });

  await pool.query(
    `UPDATE subscriptions SET canceled_at = $1, updated_at = $2 WHERE id = $3 RETURNING *`,
    [new Date(), new Date(), sub.subscription.id]
  );

  return { canceledAt: sub.subscription.currentPeriodEnd };
}

export async function resumeSubscription(userId: string) {
  const [sub] = await db
    .select()
    .from(subscriptionsTable)
    .where(and(eq(subscriptionsTable.userId, userId), eq(subscriptionsTable.status, "active")))
    .limit(1);
  if (!sub?.stripeSubscriptionId) throw new Error("No cancellable subscription");
  if (!sub.canceledAt) throw new Error("Subscription is not scheduled for cancellation");
  if (!stripeSecret) throw new Error("Stripe not configured");

  const stripe = getStripe();
  await stripe.subscriptions.update(sub.stripeSubscriptionId, {
    cancel_at_period_end: false,
  });

  await pool.query(
    `UPDATE subscriptions SET canceled_at = $1, updated_at = $2 WHERE id = $3 RETURNING *`,
    [null, new Date(), sub.id]
  );
}

// ---------- Invoices ----------

export async function getInvoiceHistory(userId: string) {
  return db
    .select()
    .from(invoicesTable)
    .where(eq(invoicesTable.userId, userId))
    .orderBy(desc(invoicesTable.createdAt))
    .limit(50);
}

// ---------- Webhook ----------

export async function handleStripeWebhook(body: string | Buffer, signature: string) {
  if (!WEBHOOK_SECRET || !stripeSecret) throw new Error("Stripe webhook not configured");

  const stripe = getStripe();
  const event = stripe.webhooks.constructEvent(body, signature, WEBHOOK_SECRET);

  // Idempotency check — skip if already processed
  const eventId = event.id;
  const [existing] = await db
    .select()
    .from(webhookEventsTable)
    .where(and(eq(webhookEventsTable.provider, "stripe"), eq(webhookEventsTable.eventId, eventId)))
    .limit(1);

  if (existing) {
    logger.info({ eventId, type: event.type }, "[Stripe] Webhook already processed, skipping");
    return { received: true, skipped: true };
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      await onCheckoutCompleted(session);
      break;
    }
    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      await onSubscriptionUpdated(subscription);
      break;
    }
    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      await onSubscriptionDeleted(subscription);
      break;
    }
    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      await onInvoicePaid(invoice);
      break;
    }
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      await onInvoicePaymentFailed(invoice);
      break;
    }
  }

  // Mark as processed
  await pool.query(
    `INSERT INTO webhook_events (provider, event_id, event_type, payload, status, processed_at) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    ["stripe", event.id, event.type, JSON.stringify(event.data.object), "processed", new Date()]
  );

  return { received: true };
}

async function onCheckoutCompleted(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;
  const planSlug = session.metadata?.planSlug;
  if (!userId || !planSlug) {
    logger.warn({ sessionId: session.id }, "[Billing] Checkout missing userId/planSlug metadata");
    return;
  }

  const plan = await getPlanBySlug(planSlug);
  if (!plan) {
    logger.warn({ planSlug }, "[Billing] Plan not found for checkout completion");
    return;
  }

  const stripeSubId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
  if (!stripeSubId) return;

  const stripe = getStripe();
  const stripeSub = (await stripe.subscriptions.retrieve(stripeSubId)) as any;

  const existing = await getUserSubscription(userId);
  if (existing) {
    await pool.query(
      `UPDATE subscriptions SET plan_id = $1, stripe_subscription_id = $2, stripe_customer_id = $3, status = $4, current_period_start = $5, current_period_end = $6, trial_start = $7, trial_end = $8, canceled_at = $9, updated_at = $10 WHERE id = $11 RETURNING *`,
      [
        plan.id,
        stripeSubId,
        session.customer as string,
        stripeSub.status,
        stripeSub.current_period_start ? new Date(stripeSub.current_period_start * 1000) : null,
        stripeSub.current_period_end ? new Date(stripeSub.current_period_end * 1000) : null,
        stripeSub.trial_start ? new Date(stripeSub.trial_start * 1000) : null,
        stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000) : null,
        null,
        new Date(),
        existing.subscription.id,
      ]
    );
  } else {
    await pool.query(
      `INSERT INTO subscriptions (user_id, plan_id, stripe_subscription_id, stripe_customer_id, status, current_period_start, current_period_end, trial_start, trial_end) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        userId,
        plan.id,
        stripeSubId,
        session.customer as string,
        stripeSub.status,
        stripeSub.current_period_start ? new Date(stripeSub.current_period_start * 1000) : null,
        stripeSub.current_period_end ? new Date(stripeSub.current_period_end * 1000) : null,
        stripeSub.trial_start ? new Date(stripeSub.trial_start * 1000) : null,
        stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000) : null,
      ]
    );
  }

  await pool.query(
    `UPDATE users SET plan = $1, stripe_customer_id = $2 WHERE id = $3 RETURNING *`,
    [plan.slug, session.customer as string, userId]
  );
}

async function onSubscriptionUpdated(sub: any) {
  const existing = await db
    .select()
    .from(subscriptionsTable)
    .where(eq(subscriptionsTable.stripeSubscriptionId, sub.id))
    .limit(1);
  if (existing.length === 0) return;

  const priceId = sub.items?.data?.[0]?.price?.id;
  const plan = priceId
    ? await db
        .select()
        .from(plansTable)
        .where(eq(plansTable.stripePriceId, priceId))
        .limit(1)
    : [];
  const planSlug = plan[0]?.slug ?? existing[0].planId;

  await pool.query(
    `UPDATE subscriptions SET plan_id = $1, status = $2, current_period_start = $3, current_period_end = $4, canceled_at = $5, updated_at = $6 WHERE id = $7 RETURNING *`,
    [
      plan[0]?.id ?? existing[0].planId,
      sub.status,
      sub.current_period_start ? new Date(sub.current_period_start * 1000) : null,
      sub.current_period_end ? new Date(sub.current_period_end * 1000) : null,
      sub.cancel_at_period_end ? new Date() : null,
      new Date(),
      existing[0].id,
    ]
  );

  if (typeof planSlug === "string") {
    await pool.query(
      `UPDATE users SET plan = $1 WHERE id = $2 RETURNING *`,
      [planSlug, existing[0].userId]
    );
  }
}

async function onSubscriptionDeleted(sub: any) {
  const existing = await db
    .select()
    .from(subscriptionsTable)
    .where(eq(subscriptionsTable.stripeSubscriptionId, sub.id))
    .limit(1);
  if (existing.length === 0) return;

  const freePlan = await getPlanBySlug("free");
  if (!freePlan) return;

  await pool.query(
    `UPDATE subscriptions SET plan_id = $1, status = $2, ended_at = $3, updated_at = $4 WHERE id = $5 RETURNING *`,
    [freePlan.id, "canceled", new Date(), new Date(), existing[0].id]
  );

  await pool.query(
    `UPDATE users SET plan = $1 WHERE id = $2 RETURNING *`,
    ["free", existing[0].userId]
  );
}

async function onInvoicePaid(inv: any) {
  if (!inv.subscription) return;
  const subId = typeof inv.subscription === "string" ? inv.subscription : inv.subscription.id;

  const existing = await db
    .select()
    .from(subscriptionsTable)
    .where(eq(subscriptionsTable.stripeSubscriptionId, subId))
    .limit(1);
  if (existing.length === 0) return;

  await pool.query(
    `INSERT INTO invoices (user_id, subscription_id, stripe_invoice_id, amount, currency, status, paid_at, period_start, period_end, invoice_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
    [
      existing[0].userId,
      existing[0].id,
      inv.id,
      inv.total ?? 0,
      inv.currency,
      "paid",
      inv.status_transitions?.paid_at ? new Date(inv.status_transitions.paid_at * 1000) : new Date(),
      inv.period_start ? new Date(inv.period_start * 1000) : null,
      inv.period_end ? new Date(inv.period_end * 1000) : null,
      inv.hosted_invoice_url ?? null,
    ]
  );

  if (existing[0].status === "past_due") {
    await pool.query(
      `UPDATE subscriptions SET status = $1, updated_at = $2 WHERE id = $3 RETURNING *`,
      ["active", new Date(), existing[0].id]
    );
  }
}

async function onInvoicePaymentFailed(inv: any) {
  if (!inv.subscription) return;
  const subId = typeof inv.subscription === "string" ? inv.subscription : inv.subscription.id;

  await pool.query(
    `UPDATE subscriptions SET status = $1, updated_at = $2 WHERE stripe_subscription_id = $3 RETURNING *`,
    ["past_due", new Date(), subId]
  );
}

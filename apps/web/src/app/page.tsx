import Link from "next/link";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { TestimonialsCarousel } from "@/components/marketing/TestimonialsCarousel";
import { FaqSection } from "@/components/marketing/FaqSection";
import { AnimatedSection, StaggerContainer, StaggerItem, FadeIn } from "@/components/ui/motion";
import {
  Store,
  BarChart3,
  MessageCircle,
  Search,
  Palette,
  HeadphonesIcon,
  CheckCircle2,
  Star,
  ArrowRight,
  Shield,
  CreditCard,
  Truck,
  RefreshCw,
} from "lucide-react";

const features = [
  {
    icon: Store,
    title: "Multi-Store Management",
    description: "Manage multiple stores from a single dashboard with unified inventory, orders, and analytics.",
  },
  {
    icon: BarChart3,
    title: "Smart Analytics",
    description: "Real-time sales reports, customer insights, and predictive analytics to grow your business.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp Integration",
    description: "Built-in WhatsApp ordering, notifications, and customer support. No third-party tools needed.",
  },
  {
    icon: Search,
    title: "SEO Optimized",
    description: "Built-in SEO tools help your products rank higher on Google and attract more customers.",
  },
  {
    icon: Palette,
    title: "100+ Themes",
    description: "Professional, mobile-responsive themes that you can customize to match your brand perfectly.",
  },
  {
    icon: HeadphonesIcon,
    title: "24/7 Support",
    description: "Dedicated support team available round the clock via WhatsApp, email, and phone.",
  },
];

const stats = [
  { value: "10k+", label: "Active Stores" },
  { value: "50k+", label: "Orders Daily" },
  { value: "99.9%", label: "Uptime" },
  { value: "4.8", label: "Rating", suffix: "/5" },
];

const tiers = [
  {
    name: "Starter",
    price: "Free",
    description: "Perfect for testing the waters and launching your first store.",
    features: ["Up to 50 products", "1 store", "Basic analytics", "WhatsApp integration", "Community support"],
    cta: "Start Free",
    href: "/register",
    featured: false,
  },
  {
    name: "Business",
    price: "$29",
    period: "/mo",
    description: "For growing businesses that need more power and flexibility.",
    features: ["Unlimited products", "3 stores", "Advanced analytics", "Custom domain", "24/7 support", "Priority support"],
    cta: "Start Free Trial",
    href: "/register",
    featured: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    description: "For large operations that need dedicated infrastructure and support.",
    features: ["Unlimited everything", "Unlimited stores", "Custom integrations", "Dedicated account manager", "SLA guarantee", "White-label option"],
    cta: "Contact Sales",
    href: "/contact",
    featured: false,
  },
];

const trustBadges = [
  { icon: Shield, label: "SSL Secure" },
  { icon: CreditCard, label: "COD & Digital Payments" },
  { icon: Truck, label: "Nationwide Delivery" },
  { icon: RefreshCw, label: "Easy Returns" },
];

export default function HomePage() {
  return (
    <>
      <MarketingNavbar />

      {/* Hero */}
      <section className="relative min-h-screen flex items-center overflow-hidden bg-zinc-950">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-emerald-600/20 via-transparent to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-emerald-800/10 via-transparent to-transparent" />
        <div className="absolute inset-0 bg-grid-pattern bg-[length:40px_40px] opacity-20" />

        <div className="relative mx-auto max-w-7xl px-4 pt-32 pb-20 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-600/30 bg-emerald-600/10 px-4 py-1.5 text-sm font-medium text-emerald-400">
                <Star className="h-4 w-4" />
                Pakistan&apos;s Fastest Growing E-Commerce Platform
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
                Launch Your
                <span className="bg-gradient-to-r from-emerald-400 to-emerald-300 bg-clip-text text-transparent"> Online Store </span>
                in Minutes
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400 sm:text-xl">
                Everything you need to start, manage, and grow your e-commerce business. No technical skills required — just your products and ambition.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex h-14 items-center gap-2 rounded-2xl bg-emerald-600 px-8 text-base font-bold text-white shadow-2xl shadow-emerald-600/30 transition-all hover:bg-emerald-500 hover:shadow-xl hover:shadow-emerald-500/30 hover:-translate-y-0.5 active:translate-y-0"
                >
                  Start Free
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  href="/features"
                  className="inline-flex h-14 items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900/50 px-8 text-base font-bold text-zinc-200 backdrop-blur-sm transition-all hover:border-zinc-500 hover:bg-zinc-800/50 hover:text-white"
                >
                  View Demo
                </Link>
              </div>
              <p className="mt-4 text-sm text-zinc-500">No credit card required · Free forever plan · 14-day free trial on Business</p>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Trust Badges Bar */}
      <section className="border-y border-zinc-800 bg-zinc-950">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-8">
            {trustBadges.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-2 text-sm text-zinc-400">
                <Icon className="h-4 w-4 text-emerald-400" />
                {label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative overflow-hidden bg-zinc-950 py-24">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-600/5 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Everything you need to run your online store
              </h2>
              <p className="mt-4 text-lg text-zinc-400">
                Powerful features designed to help you start, manage, and scale your e-commerce business.
              </p>
            </div>
          </AnimatedSection>

          <StaggerContainer className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <StaggerItem key={feature.title}>
                <div className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 backdrop-blur-sm transition-all hover:border-zinc-700 hover:bg-zinc-900/80">
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-600/5 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                  <div className="relative">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-600/10">
                      <feature.icon className="h-6 w-6 text-emerald-400" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-white">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">{feature.description}</p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Stats */}
      <section className="relative border-y border-zinc-800 bg-zinc-900 py-20">
        <div className="absolute inset-0 bg-grid-pattern bg-[length:40px_40px] opacity-10" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <StaggerContainer className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <StaggerItem key={stat.label}>
                <div className="text-center">
                  <div className="text-4xl font-extrabold text-white sm:text-5xl">
                    {stat.value}
                    {stat.suffix && <span className="text-lg text-zinc-400">{stat.suffix}</span>}
                  </div>
                  <div className="mt-2 text-sm font-medium text-zinc-400">{stat.label}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="bg-zinc-950 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Simple, transparent pricing
              </h2>
              <p className="mt-4 text-lg text-zinc-400">
                Start for free, upgrade as you grow. No hidden fees, no surprises.
              </p>
            </div>
          </AnimatedSection>

          <StaggerContainer className="mt-16 grid gap-8 lg:grid-cols-3">
            {tiers.map((tier) => (
              <StaggerItem key={tier.name}>
                <div
                  className={`relative flex flex-col rounded-2xl border p-8 transition-all hover:-translate-y-1 hover:shadow-xl ${
                    tier.featured
                      ? "border-emerald-600/50 bg-emerald-600/5 shadow-lg shadow-emerald-600/10"
                      : "border-zinc-800 bg-zinc-900/50"
                  }`}
                >
                  {tier.featured && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="inline-flex items-center rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-lg">
                        Most Popular
                      </span>
                    </div>
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-white">{tier.name}</h3>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-4xl font-extrabold text-white">{tier.price}</span>
                      {tier.period && <span className="text-sm text-zinc-400">{tier.period}</span>}
                    </div>
                    <p className="mt-2 text-sm text-zinc-400">{tier.description}</p>
                    <ul className="mt-6 space-y-3">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-start gap-3 text-sm text-zinc-300">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-8">
                    <Link
                      href={tier.href}
                      className={`flex h-12 w-full items-center justify-center rounded-xl text-sm font-bold transition-all ${
                        tier.featured
                          ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500 hover:shadow-xl"
                          : "border border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800"
                      }`}
                    >
                      {tier.cta}
                    </Link>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>

          <AnimatedSection delay={2}>
            <div className="mt-12 text-center">
              <p className="text-sm text-zinc-500">
                All plans include a 14-day free trial on Business features.{' '}
                <Link href="/pricing" className="font-semibold text-emerald-400 hover:text-emerald-300">
                  Compare plans &rarr;
                </Link>
              </p>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-zinc-800 bg-zinc-900 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Trusted by store owners across Pakistan
              </h2>
              <p className="mt-4 text-lg text-zinc-400">
                Hear from businesses that have transformed their operations with StorezenPK.
              </p>
            </div>
          </AnimatedSection>
          <div className="mt-16">
            <TestimonialsCarousel />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-zinc-950 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <AnimatedSection>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Frequently asked questions
              </h2>
              <p className="mt-4 text-lg text-zinc-400">
                Everything you need to know about StorezenPK.
              </p>
            </div>
          </AnimatedSection>
          <div className="mt-16">
            <FaqSection />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden border-t border-zinc-800 bg-zinc-900 py-24">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-600/15 via-transparent to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <AnimatedSection>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Ready to launch your store?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-zinc-400">
              Join 10,000+ Pakistani businesses already selling with StorezenPK. Start free, no credit card required.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-14 items-center gap-2 rounded-2xl bg-emerald-600 px-8 text-base font-bold text-white shadow-2xl shadow-emerald-600/30 transition-all hover:bg-emerald-500 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
              >
                Start Free
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex h-14 items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-800/50 px-8 text-base font-bold text-zinc-200 backdrop-blur-sm transition-all hover:border-zinc-500 hover:bg-zinc-800 hover:text-white"
              >
                Talk to Sales
              </Link>
            </div>
          </AnimatedSection>
        </div>
      </section>

      <MarketingFooter />
    </>
  );
}

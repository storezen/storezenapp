import Link from "next/link";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { AnimatedSection, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import {
  Store,
  ShoppingBag,
  BarChart3,
  Megaphone,
  Truck,
  Palette,
  MessageCircle,
  Search,
  HeadphonesIcon,
  Globe,
  Shield,
  Zap,
  ArrowRight,
} from "lucide-react";

const sections = [
  {
    id: "store-management",
    title: "Store Management",
    subtitle: "Manage every aspect of your store from one powerful dashboard.",
    icon: Store,
    features: [
      { icon: Store, title: "Multi-Store Support", description: "Run multiple stores from a single dashboard. Switch between stores instantly." },
      { icon: Globe, title: "Custom Domains", description: "Connect your own domain or purchase one through our integrated partners." },
      { icon: Shield, title: "Role-Based Access", description: "Add team members with granular permissions. Control who sees what." },
      { icon: Zap, title: "One-Click Setup", description: "Get your store up and running in minutes with our guided setup wizard." },
    ],
  },
  {
    id: "orders",
    title: "Order Management",
    subtitle: "Process, track, and fulfill orders efficiently.",
    icon: ShoppingBag,
    features: [
      { icon: ShoppingBag, title: "Order Dashboard", description: "View, filter, and manage all orders from a single interface." },
      { icon: Truck, title: "Order Tracking", description: "Real-time tracking updates for you and your customers." },
      { icon: MessageCircle, title: "WhatsApp Notifications", description: "Automatic order updates sent directly to customers via WhatsApp." },
      { icon: HeadphonesIcon, title: "Return Management", description: "Handle returns and exchanges seamlessly with automated workflows." },
    ],
  },
  {
    id: "analytics",
    title: "Analytics & Insights",
    subtitle: "Data-driven decisions to grow your business.",
    icon: BarChart3,
    features: [
      { icon: BarChart3, title: "Sales Reports", description: "Detailed revenue, order, and product performance reports with visual charts." },
      { icon: BarChart3, title: "Customer Insights", description: "Understand your customers' buying patterns and preferences." },
      { icon: BarChart3, title: "Inventory Analytics", description: "Track stock levels, forecast demand, and prevent stockouts." },
      { icon: BarChart3, title: "Export Reports", description: "Export any report as CSV or PDF for further analysis." },
    ],
  },
  {
    id: "marketing",
    title: "Marketing Tools",
    subtitle: "Built-in tools to attract and retain customers.",
    icon: Megaphone,
    features: [
      { icon: Search, title: "SEO Optimization", description: "Built-in SEO tools including meta tags, sitemaps, and structured data." },
      { icon: Megaphone, title: "Discount & Coupons", description: "Create discount codes, flash sales, and promotional campaigns." },
      { icon: MessageCircle, title: "WhatsApp Marketing", description: "Send bulk updates, promotions, and catalogs via WhatsApp." },
      { icon: BarChart3, title: "Social Media", description: "Integrate social media sharing and product tagging." },
    ],
  },
  {
    id: "shipping",
    title: "Shipping & Delivery",
    subtitle: "Nationwide delivery made simple and reliable.",
    icon: Truck,
    features: [
      { icon: Truck, title: "COD Available", description: "Cash on Delivery supported nationwide. Your customers pay when they receive." },
      { icon: Truck, title: "Nationwide Coverage", description: "Deliver to 23+ cities across Pakistan. Including remote areas." },
      { icon: Truck, title: "Real-Time Tracking", description: "Track every order from dispatch to delivery with live updates." },
      { icon: Truck, title: "Multiple Carriers", description: "Choose from multiple delivery partners for best rates and coverage." },
    ],
  },
  {
    id: "themes",
    title: "Store Themes",
    subtitle: "Beautiful, professional themes that make your store stand out.",
    icon: Palette,
    features: [
      { icon: Palette, title: "100+ Themes", description: "Choose from our growing library of professional, mobile-responsive themes." },
      { icon: Palette, title: "Customizable", description: "Customize colors, fonts, layouts, and more. No coding required." },
      { icon: Palette, title: "Mobile Optimized", description: "Every theme is fully responsive and optimized for mobile shoppers." },
      { icon: Palette, title: "Fast Loading", description: "Optimized for speed. Lightweight code means your store loads in seconds." },
    ],
  },
];

export default function FeaturesPage() {
  return (
    <>
      <MarketingNavbar />
      <main className="bg-zinc-950 pt-24">
        <section className="relative overflow-hidden py-20">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-600/10 via-transparent to-transparent" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="mx-auto max-w-3xl text-center">
                <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                  Powerful features for your online store
                </h1>
                <p className="mt-4 text-lg text-zinc-400">
                  Everything you need to start, manage, and scale your e-commerce business in Pakistan.
                </p>
              </div>
            </AnimatedSection>
          </div>
        </section>

        {sections.map((section, i) => (
          <section
            key={section.id}
            id={section.id}
            className={`py-20 ${i % 2 === 0 ? "" : "border-t border-zinc-800 bg-zinc-900/20"}`}
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <AnimatedSection>
                <div className="mx-auto max-w-2xl text-center">
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600/10">
                    <section.icon className="h-6 w-6 text-emerald-400" />
                  </div>
                  <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {section.title}
                  </h2>
                  <p className="mt-3 text-lg text-zinc-400">{section.subtitle}</p>
                </div>
              </AnimatedSection>

              <StaggerContainer className="mt-16 grid gap-6 sm:grid-cols-2">
                {section.features.map((feature) => (
                  <StaggerItem key={feature.title}>
                    <div className="group rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 transition-all hover:border-zinc-700 hover:bg-zinc-900/80 sm:p-8">
                      <div className="flex items-start gap-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10">
                          <feature.icon className="h-5 w-5 text-emerald-400" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-white">{feature.title}</h3>
                          <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{feature.description}</p>
                        </div>
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </section>
        ))}

        <section className="border-t border-zinc-800 bg-zinc-900 py-20">
          <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <AnimatedSection>
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Ready to experience these features?
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-lg text-zinc-400">
                Start your free trial today. No credit card required.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link
                  href="/register"
                  className="inline-flex h-14 items-center gap-2 rounded-2xl bg-emerald-600 px-8 text-base font-bold text-white shadow-2xl shadow-emerald-600/30 transition-all hover:bg-emerald-500 hover:shadow-xl hover:-translate-y-0.5"
                >
                  Start Free
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex h-14 items-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-800/50 px-8 text-base font-bold text-zinc-200 backdrop-blur-sm transition-all hover:border-zinc-500 hover:bg-zinc-800 hover:text-white"
                >
                  View Pricing
                </Link>
              </div>
            </AnimatedSection>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}

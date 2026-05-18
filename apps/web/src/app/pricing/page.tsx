"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { AnimatedSection, StaggerContainer, StaggerItem } from "@/components/ui/motion";
import { CheckCircle2, ArrowRight, HelpCircle } from "lucide-react";

const plans = [
  {
    name: "Starter",
    monthlyPrice: "$0",
    annualPrice: "$0",
    description: "Perfect for testing and launching your first store.",
    features: [
      { text: "Up to 50 products", included: true },
      { text: "1 store", included: true },
      { text: "Basic analytics", included: true },
      { text: "WhatsApp integration", included: true },
      { text: "Community support", included: true },
      { text: "Custom domain", included: false },
      { text: "Advanced analytics", included: false },
      { text: "Priority support", included: false },
      { text: "Unlimited products", included: false },
    ],
    cta: "Start Free",
    href: "/register",
    featured: false,
  },
  {
    name: "Business",
    monthlyPrice: "$29",
    annualPrice: "$290",
    description: "For growing businesses that need more power.",
    features: [
      { text: "Unlimited products", included: true },
      { text: "3 stores", included: true },
      { text: "Advanced analytics", included: true },
      { text: "WhatsApp integration", included: true },
      { text: "24/7 support", included: true },
      { text: "Custom domain", included: true },
      { text: "Priority support", included: true },
      { text: "Dedicated account manager", included: false },
      { text: "Custom integrations", included: false },
    ],
    cta: "Start Free Trial",
    href: "/register",
    featured: true,
  },
  {
    name: "Enterprise",
    monthlyPrice: "Custom",
    annualPrice: "Custom",
    description: "For large operations needing dedicated infrastructure.",
    features: [
      { text: "Unlimited everything", included: true },
      { text: "Unlimited stores", included: true },
      { text: "Custom integrations", included: true },
      { text: "Dedicated account manager", included: true },
      { text: "SLA guarantee", included: true },
      { text: "White-label option", included: true },
      { text: "On-premise deployment", included: true },
      { text: "24/7 phone support", included: true },
      { text: "API rate limit increase", included: true },
    ],
    cta: "Contact Sales",
    href: "/contact",
    featured: false,
  },
];

const faqs = [
  {
    q: "Can I switch plans later?",
    a: "Yes, you can upgrade or downgrade at any time. Upgrades take effect immediately, downgrades apply at the end of your billing cycle.",
  },
  {
    q: "Is there a free trial for paid plans?",
    a: "Absolutely! All paid plans come with a 14-day free trial. No credit card required to start.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We accept all major credit cards, JazzCash, and Easypaisa. Enterprise customers can also pay via bank transfer.",
  },
  {
    q: "Do you offer discounts for annual billing?",
    a: "Yes! Annual billing saves you roughly 17% compared to monthly billing on the Business plan.",
  },
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(false);

  return (
    <>
      <MarketingNavbar />
      <main className="bg-zinc-950 pt-24">
        <section className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="mx-auto max-w-2xl text-center">
                <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                  Simple, transparent pricing
                </h1>
                <p className="mt-4 text-lg text-zinc-400">
                  Choose the plan that fits your business. Start free, upgrade as you grow.
                </p>
              </div>
            </AnimatedSection>

            <AnimatedSection delay={1}>
              <div className="mt-10 flex items-center justify-center gap-4">
                <span className={`text-sm font-medium ${!annual ? "text-white" : "text-zinc-500"}`}>Monthly</span>
                <button
                  type="button"
                  onClick={() => setAnnual(!annual)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    annual ? "bg-emerald-600" : "bg-zinc-700"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform ${
                      annual ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
                <span className={`text-sm font-medium ${annual ? "text-white" : "text-zinc-500"}`}>
                  Annual
                  <span className="ml-1.5 rounded-full bg-emerald-600/20 px-2 py-0.5 text-xs font-semibold text-emerald-400">
                    Save 17%
                  </span>
                </span>
              </div>
            </AnimatedSection>

            <StaggerContainer className="mt-12 grid gap-8 lg:grid-cols-3">
              {plans.map((plan) => (
                <StaggerItem key={plan.name}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    className={`relative flex flex-col rounded-2xl border p-8 transition-shadow ${
                      plan.featured
                        ? "border-emerald-600/50 bg-emerald-600/5 shadow-xl shadow-emerald-600/10"
                        : "border-zinc-800 bg-zinc-900/50"
                    }`}
                  >
                    {plan.featured && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="inline-flex items-center rounded-full bg-emerald-600 px-4 py-1 text-xs font-bold text-white shadow-lg">
                          Most Popular
                        </span>
                      </div>
                    )}
                    <div>
                      <h3 className="text-xl font-bold text-white">{plan.name}</h3>
                      <div className="mt-4 flex items-baseline gap-1">
                        <span className="text-5xl font-extrabold text-white">
                          {annual ? plan.annualPrice : plan.monthlyPrice}
                        </span>
                        {plan.monthlyPrice !== "Custom" && (
                          <span className="text-sm text-zinc-400">{annual ? "/yr" : "/mo"}</span>
                        )}
                      </div>
                      {annual && plan.monthlyPrice !== "Custom" && (
                        <p className="mt-1 text-xs text-zinc-500">
                          {`Billed $${parseInt(plan.annualPrice.replace("$", ""))}/year`}
                        </p>
                      )}
                      <p className="mt-3 text-sm text-zinc-400">{plan.description}</p>
                    </div>

                    <div className="mt-8 flex-1">
                      <ul className="space-y-3">
                        {plan.features.map((f) => (
                          <li key={f.text} className="flex items-start gap-3 text-sm">
                            {f.included ? (
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                            ) : (
                              <span className="mt-0.5 block h-4 w-4 shrink-0 rounded-full border border-zinc-700" />
                            )}
                            <span className={f.included ? "text-zinc-300" : "text-zinc-600"}>{f.text}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8">
                      <Link
                        href={plan.href}
                        className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all ${
                          plan.featured
                            ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/25 hover:bg-emerald-500"
                            : "border border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-800"
                        }`}
                      >
                        {plan.cta}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </motion.div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        <section className="border-t border-zinc-800 bg-zinc-900/50 py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="mb-12 text-center">
                <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Pricing FAQ
                </h2>
                <p className="mt-2 text-zinc-400">Got questions about pricing? We&apos;ve got answers.</p>
              </div>
            </AnimatedSection>

            <div className="space-y-4">
              {faqs.map((faq) => (
                <AnimatedSection key={faq.q} delay={0.1}>
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
                    <div className="flex items-start gap-3">
                      <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                      <div>
                        <h3 className="font-semibold text-white">{faq.q}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-zinc-400">{faq.a}</p>
                      </div>
                    </div>
                  </div>
                </AnimatedSection>
              ))}
            </div>

            <div className="mt-12 text-center">
              <p className="text-sm text-zinc-400">
                Still have questions?{" "}
                <Link href="/contact" className="font-semibold text-emerald-400 hover:text-emerald-300">
                  Contact our team
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}

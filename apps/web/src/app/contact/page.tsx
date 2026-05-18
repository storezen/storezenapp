"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { AnimatedSection } from "@/components/ui/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  MessageCircle,
  Mail,
  MapPin,
  Send,
  CheckCircle2,
  Clock,
} from "lucide-react";

const infoCards = [
  {
    Icon: MessageCircle,
    title: "WhatsApp",
    value: "+92 300 1234567",
    detail: "Fastest response · 9 AM – 10 PM",
    color: "bg-emerald-500/10 text-emerald-400",
    href: "https://wa.me/923001234567",
  },
  {
    Icon: Mail,
    title: "Email",
    value: "hello@storezen.pk",
    detail: "We reply within 24 hours",
    color: "bg-blue-500/10 text-blue-400",
    href: "mailto:hello@storezen.pk",
  },
  {
    Icon: MapPin,
    title: "Location",
    value: "Lahore, Pakistan",
    detail: "Serving businesses nationwide",
    color: "bg-amber-500/10 text-amber-400",
  },
  {
    Icon: Clock,
    title: "Hours",
    value: "9 AM – 10 PM",
    detail: "Monday to Saturday",
    color: "bg-violet-500/10 text-violet-400",
  },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Enter your name";
    if (!form.email.trim()) next.email = "Enter your email";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = "Enter a valid email";
    if (!form.message.trim()) next.message = "Enter a message";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setTimeout(() => { setSent(true); setLoading(false); }, 1200);
  }

  return (
    <>
      <MarketingNavbar />
      <main className="bg-zinc-950 pt-24">
        <section className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <div className="mx-auto max-w-2xl text-center">
                <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                  Get in touch
                </h1>
                <p className="mt-4 text-lg text-zinc-400">
                  Have a question about StorezenPK? We&apos;d love to hear from you.
                </p>
              </div>
            </AnimatedSection>

            <div className="mt-16 grid gap-8 lg:grid-cols-[1fr,400px]">
              <AnimatedSection>
                <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8">
                  <h2 className="mb-6 text-lg font-bold text-white">Send us a message</h2>

                  {sent ? (
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="flex flex-col items-center py-12 text-center"
                    >
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.1, type: "spring", damping: 15 }}
                        className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10"
                      >
                        <CheckCircle2 className="h-8 w-8 text-emerald-400" />
                      </motion.div>
                      <h3 className="text-xl font-bold text-white">Message sent!</h3>
                      <p className="mt-1.5 text-sm text-zinc-400">We&apos;ll get back to you within one business day.</p>
                      <Button
                        type="button"
                        variant="secondary"
                        className="mt-6"
                        onClick={() => setSent(false)}
                      >
                        Send another
                      </Button>
                    </motion.div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-5">
                      <div>
                        <label htmlFor="name" className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                          Name
                        </label>
                        <Input
                          id="name"
                          className={cn("mt-1.5 h-12 rounded-xl border-zinc-700 bg-zinc-800/50 text-white placeholder:text-zinc-500", fieldErrors.name && "border-red-500")}
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Your name"
                          autoComplete="name"
                          required
                        />
                        {fieldErrors.name && <p className="mt-1 text-xs text-red-400">{fieldErrors.name}</p>}
                      </div>
                      <div>
                        <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                          Email
                        </label>
                        <Input
                          id="email"
                          type="email"
                          className={cn("mt-1.5 h-12 rounded-xl border-zinc-700 bg-zinc-800/50 text-white placeholder:text-zinc-500", fieldErrors.email && "border-red-500")}
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="you@example.com"
                          autoComplete="email"
                          required
                        />
                        {fieldErrors.email && <p className="mt-1 text-xs text-red-400">{fieldErrors.email}</p>}
                      </div>
                      <div>
                        <label htmlFor="message" className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                          Message
                        </label>
                        <Textarea
                          id="message"
                          className={cn("mt-1.5 min-h-[140px] rounded-xl border-zinc-700 bg-zinc-800/50 text-white placeholder:text-zinc-500", fieldErrors.message && "border-red-500")}
                          value={form.message}
                          onChange={(e) => setForm({ ...form, message: e.target.value })}
                          placeholder="Tell us about your project..."
                          required
                        />
                        {fieldErrors.message && <p className="mt-1 text-xs text-red-400">{fieldErrors.message}</p>}
                      </div>
                      <Button
                        type="submit"
                        loading={loading}
                        size="lg"
                        variant="accent"
                        className="h-12 w-full text-[15px]"
                      >
                        <Send className="h-4 w-4" />
                        Send message
                      </Button>
                    </form>
                  )}
                </div>
              </AnimatedSection>

              <div className="space-y-4">
                {infoCards.map(({ Icon, title, value, detail, color, href }, i) => (
                  <motion.div
                    key={title}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.06 }}
                  >
                    <div
                      className={`flex items-start gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5 transition-all hover:border-zinc-700 ${href ? "cursor-pointer" : ""}`}
                      {...(href ? { onClick: () => window.open(href, "_blank") } : {})}
                    >
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
                        <Icon className="h-5 w-5" strokeWidth={2} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{title}</p>
                        <p className="text-sm text-zinc-300">{value}</p>
                        <p className="mt-0.5 text-xs text-zinc-500">{detail}</p>
                      </div>
                    </div>
                  </motion.div>
                ))}

                <motion.a
                  href="https://wa.me/923001234567"
                  target="_blank"
                  rel="noopener noreferrer"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 }}
                  className="mt-4 flex items-center gap-4 rounded-2xl border-2 border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-emerald-600/10 p-5 transition-all hover:border-emerald-500/40"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-lg shadow-emerald-500/20">
                    <MessageCircle className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-white">Chat on WhatsApp</p>
                    <p className="mt-0.5 text-sm text-zinc-400">Fastest way to reach the team</p>
                  </div>
                  <div className="ml-auto">
                    <div className="flex h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  </div>
                </motion.a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}

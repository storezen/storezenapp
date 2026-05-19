"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { AnimatedSection } from "@/components/ui/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useOptionalPublicStore } from "@/contexts/PublicStoreContext";
import {
  MessageCircle,
  Mail,
  MapPin,
  Send,
  CheckCircle2,
} from "lucide-react";

export default function StoreContactPage() {
  const ctx = useOptionalPublicStore();
  const store = ctx?.store;

  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const whatsappNumber = store?.whatsappNumber;
  const waLink = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, "")}`
    : null;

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
    <div className="shop-container py-16 md:py-20">
      <AnimatedSection>
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-zinc-900 sm:text-5xl">
            Contact {store?.name || "Us"}
          </h1>
          <p className="mt-4 text-lg text-zinc-500">
            We&apos;d love to hear from you. Get in touch with us.
          </p>
        </div>
      </AnimatedSection>

      <div className="mt-16 grid gap-8 lg:grid-cols-[1fr,400px]">
        <AnimatedSection>
          <div className="rounded-2xl border border-zinc-200 bg-white p-8">
            <h2 className="mb-6 text-lg font-bold text-zinc-900">Send us a message</h2>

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
                  className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100"
                >
                  <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                </motion.div>
                <h3 className="text-xl font-bold text-zinc-900">Message sent!</h3>
                <p className="mt-1.5 text-sm text-zinc-500">We&apos;ll get back to you soon.</p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-6"
                  onClick={() => setSent(false)}
                >
                  Send another
                </Button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="name" className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Name
                  </label>
                  <Input
                    id="name"
                    className={cn("mt-1.5 h-12 rounded-xl", fieldErrors.name && "border-red-500")}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    autoComplete="name"
                    required
                  />
                  {fieldErrors.name && <p className="mt-1 text-xs text-red-500">{fieldErrors.name}</p>}
                </div>
                <div>
                  <label htmlFor="email" className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    className={cn("mt-1.5 h-12 rounded-xl", fieldErrors.email && "border-red-500")}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                  />
                  {fieldErrors.email && <p className="mt-1 text-xs text-red-500">{fieldErrors.email}</p>}
                </div>
                <div>
                  <label htmlFor="message" className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Message
                  </label>
                  <Textarea
                    id="message"
                    className={cn("mt-1.5 min-h-[140px] rounded-xl", fieldErrors.message && "border-red-500")}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="How can we help you?"
                    required
                  />
                  {fieldErrors.message && <p className="mt-1 text-xs text-red-500">{fieldErrors.message}</p>}
                </div>
                <Button
                  type="submit"
                  loading={loading}
                  size="lg"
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
          {whatsappNumber && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div
                className="flex items-start gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:border-zinc-300 cursor-pointer"
                onClick={() => waLink && window.open(waLink, "_blank")}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-zinc-900">WhatsApp</p>
                  <p className="text-sm text-zinc-600">{whatsappNumber}</p>
                  <p className="mt-0.5 text-xs text-zinc-400">Fastest response</p>
                </div>
              </div>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="flex items-start gap-4 rounded-2xl border border-zinc-200 bg-white p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-zinc-900">Email</p>
                <p className="text-sm text-zinc-600">Contact form above</p>
                <p className="mt-0.5 text-xs text-zinc-400">We reply within 24 hours</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <div className="flex items-start gap-4 rounded-2xl border border-zinc-200 bg-white p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-zinc-900">Location</p>
                <p className="text-sm text-zinc-600">Pakistan</p>
                <p className="mt-0.5 text-xs text-zinc-400">Serving customers nationwide</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const faqs = [
  {
    q: "How do I get started with StorezenPK?",
    a: "Getting started is easy. Simply create an account by clicking 'Start Free' and you'll have your store set up in minutes. No technical skills required — our guided setup will walk you through everything.",
  },
  {
    q: "Can I use my own domain name?",
    a: "Yes! All Business and Enterprise plans include custom domain support. You can connect your existing domain or purchase a new one through our integrated domain partners.",
  },
  {
    q: "What payment methods can I accept?",
    a: "StorezenPK supports Cash on Delivery (COD), JazzCash, and Easypaisa. We are constantly adding more payment options to serve your customers better.",
  },
  {
    q: "Is there a limit on products I can add?",
    a: "The Starter plan includes up to 50 products. Business and Enterprise plans have unlimited products, so your catalog can grow as your business grows.",
  },
  {
    q: "Can I sell in multiple cities?",
    a: "Absolutely! Our platform supports nationwide delivery across all major cities in Pakistan, including Karachi, Lahore, Islamabad, and 20+ more cities.",
  },
  {
    q: "Do you offer WhatsApp integration?",
    a: "Yes! Our built-in WhatsApp integration lets you send order updates, respond to customer inquiries, and share product catalogs directly through WhatsApp. Available on all plans.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="space-y-3">
        {faqs.map((faq, i) => {
          const isOpen = openIndex === i;
          return (
            <div
              key={i}
              className={cn(
                "overflow-hidden rounded-2xl border transition-colors duration-300",
                isOpen
                  ? "border-emerald-600/30 bg-emerald-600/5"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
              )}
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : i)}
                className="flex w-full items-center justify-between px-6 py-5 text-left"
              >
                <span className="text-base font-semibold text-white sm:text-lg">
                  {faq.q}
                </span>
                <ChevronDown
                  className={cn(
                    "h-5 w-5 shrink-0 text-zinc-400 transition-transform duration-300",
                    isOpen && "rotate-180 text-emerald-400"
                  )}
                />
              </button>
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                  >
                    <div className="border-t border-zinc-800 px-6 pb-6 pt-4">
                      <p className="text-sm leading-relaxed text-zinc-400">
                        {faq.a}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

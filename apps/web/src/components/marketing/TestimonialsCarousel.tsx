"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Star, Quote } from "lucide-react";

const testimonials = [
  {
    quote: "StorezenPK transformed our business. We went from 10 orders a day to over 200 within three months. The WhatsApp integration alone is worth it.",
    author: "Ahmed Hassan",
    store: "TrendyWear Lahore",
    rating: 5,
  },
  {
    quote: "The multi-store feature lets me manage all three of my brands from one dashboard. Analytics, inventory, orders — everything just works.",
    author: "Fatima Khan",
    store: "BeautyBoutique.pk",
    rating: 5,
  },
  {
    quote: "Setup took literally 15 minutes. I had my first order within an hour. The 100+ themes meant I found the perfect look right away.",
    author: "Usman Ali",
    store: "GadgetZone PK",
    rating: 5,
  },
  {
    quote: "Their 24/7 support is incredible. Had a payment issue at midnight on Friday — resolved in 10 minutes. That's service.",
    author: "Sana Tariq",
    store: "HomeEssentials",
    rating: 5,
  },
];

export function TestimonialsCarousel() {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setDirection(1);
      setCurrent((c) => (c + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const goTo = (index: number) => {
    setDirection(index > current ? 1 : -1);
    setCurrent(index);
  };

  const goPrev = () => {
    setDirection(-1);
    setCurrent((c) => (c - 1 + testimonials.length) % testimonials.length);
  };

  const goNext = () => {
    setDirection(1);
    setCurrent((c) => (c + 1) % testimonials.length);
  };

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 300 : -300, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d < 0 ? 300 : -300, opacity: 0 }),
  };

  return (
    <div className="relative mx-auto max-w-3xl">
      <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-900/50 p-8 backdrop-blur-sm sm:p-12">
        <Quote className="absolute right-8 top-8 h-12 w-12 text-emerald-600/20" />

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={current}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <div className="mb-4 flex gap-1">
              {Array.from({ length: testimonials[current].rating }).map((_, i) => (
                <Star key={i} className="h-5 w-5 fill-emerald-400 text-emerald-400" />
              ))}
            </div>
            <blockquote className="text-lg leading-relaxed text-zinc-200 sm:text-xl">
              &ldquo;{testimonials[current].quote}&rdquo;
            </blockquote>
            <div className="mt-6">
              <p className="font-semibold text-white">{testimonials[current].author}</p>
              <p className="text-sm text-zinc-400">{testimonials[current].store}</p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={goPrev}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 text-zinc-400 transition-colors hover:border-zinc-500 hover:text-white"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex gap-2">
          {testimonials.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === current ? "w-8 bg-emerald-500" : "w-2 bg-zinc-600 hover:bg-zinc-500"
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={goNext}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 text-zinc-400 transition-colors hover:border-zinc-500 hover:text-white"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

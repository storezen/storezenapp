"use client";

import { useEffect, useState } from "react";

const COLORS = ["#22c55e", "#10b981", "#f59e0b", "#3b82f6", "#8b5cf6", "#ec4899"];
const SHAPES = ["circle", "square"];

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  shape: string;
  size: number;
  rotation: number;
  speedX: number;
  speedY: number;
  rotationSpeed: number;
}

export function Confetti({ active = true }: { active?: boolean }) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (!active || reducedMotion) return;
    const items: Particle[] = Array.from({ length: 60 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: -10 - Math.random() * 20,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
      size: 4 + Math.random() * 6,
      rotation: Math.random() * 360,
      speedX: (Math.random() - 0.5) * 2,
      speedY: 1.5 + Math.random() * 2.5,
      rotationSpeed: (Math.random() - 0.5) * 10,
    }));
    setParticles(items);

    let frame: number;
    let start = performance.now();

    function animate(now: number) {
      const elapsed = (now - start) / 1000;
      if (elapsed > 4) {
        setParticles([]);
        return;
      }
      setParticles((prev) =>
        prev.map((p) => ({
          ...p,
          x: p.x + p.speedX * 0.3,
          y: p.y + p.speedY * 0.3,
          rotation: p.rotation + p.rotationSpeed,
        }))
      );
      frame = requestAnimationFrame(animate);
    }

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [active]);

  if (particles.length === 0) return null;

  if (reducedMotion) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden" aria-hidden="true">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.shape === "circle" ? p.size : p.size * 1.4,
            backgroundColor: p.color,
            borderRadius: p.shape === "circle" ? "50%" : "2px",
            transform: `rotate(${p.rotation}deg)`,
            opacity: p.y > 90 ? Math.max(0, 1 - (p.y - 90) / 10) : 1,
          }}
        />
      ))}
    </div>
  );
}

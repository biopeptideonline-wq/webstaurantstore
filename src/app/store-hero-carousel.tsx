"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";

type Props = {
  as: "section" | "header";
  className: string;
  images: string[];
  children: ReactNode;
};

export function StoreHeroCarousel({ as, className, images, children }: Props) {
  const [activeIndex, setActiveIndex] = useState(0);
  const slides = images.filter(Boolean);
  const Element = as;

  useEffect(() => {
    setActiveIndex((index) => Math.min(index, Math.max(0, slides.length - 1)));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  return (
    <Element className={`store-hero-carousel ${className}${slides.length ? " has-slides" : ""}`}>
      {slides.map((src, index) => (
        <div
          aria-hidden="true"
          className={`store-hero-slide${index === activeIndex ? " is-active" : ""}`}
          key={`${src}-${index}`}
          style={{ backgroundImage: `url("${src}")` }}
        />
      ))}
      {children}
      {slides.length > 1 && (
        <div aria-label="Hero slides" className="store-hero-slide-controls" role="group">
          {slides.map((_, index) => (
            <button
              aria-label={`Show slide ${index + 1}`}
              aria-pressed={index === activeIndex}
              className={index === activeIndex ? "is-active" : ""}
              key={index}
              onClick={() => setActiveIndex(index)}
              type="button"
            />
          ))}
        </div>
      )}
    </Element>
  );
}

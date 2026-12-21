import { useEffect } from "react";

const revealSelectors = [
  ".lcqc-discover-copy",
  ".lcqc-discover-image",
  ".lcqc-dining-card",
  ".lcqc-wedding-copy",
  ".restaurant-card",
  ".private-space",
  ".wedding-package-card",
  ".social-event-card",
  ".meeting-room-card",
  ".experience-card",
  ".venue-card",
  ".archived-story"
].join(", ");

export function useLcqcMotion(pathname, search) {
  useEffect(() => {
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(max-width: 768px)").matches
    ) {
      return;
    }

    const main = document.getElementById("main-content");

    if (!main) return;

    const targets = Array.from(
      main.querySelectorAll(revealSelectors)
    );

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("lcqc-motion-enter");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: "0px 0px 65px 0px",
        threshold: 0
      }
    );

    targets.forEach((target) => {
      if (target.getBoundingClientRect().top >= window.innerHeight) {
        observer.observe(target);
      }
    });

    return () => {
      observer.disconnect();

      targets.forEach((target) => {
        target.classList.remove("lcqc-motion-enter");
      });
    };
  }, [pathname, search]);
}
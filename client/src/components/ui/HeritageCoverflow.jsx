import { useEffect, useRef, useState } from "react";
import "./HeritageCoverflow.css";

const images = [
  { src: "/Landing/Las Casas QC Photos-120.jpg", alt: "Las Casas Quezon City garden and heritage architecture" },
  { src: "/homepage/cover/1.jpg", alt: "Las Casas Quezon City property photograph 1" },
  { src: "/homepage/cover/2.jpg", alt: "Las Casas Quezon City property photograph 2" },
  { src: "/homepage/cover/3.jpg", alt: "Las Casas Quezon City property photograph 3" },
  { src: "/homepage/cover/4.jpg", alt: "Las Casas Quezon City property photograph 4" },
  { src: "/homepage/cover/food-web hero.jpg", alt: "Dining at Las Casas Quezon City" },
  { src: "/homepage/cover/meetingsCover.jpg", alt: "Meetings and events at Las Casas Quezon City" },
  { src: "/homepage/cover/REDEFINE-4014.jpg", alt: "A view of Las Casas Quezon City" },
];

const count = images.length;
const wrap = (index) => (index + count) % count;

export default function HeritageCoverflow() {
  const rootRef = useRef(null);
  const pointer = useRef(null);
  const dragged = useRef(false);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);

  const step = (amount) => setActive((current) => wrap(current + amount));

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReduced(query.matches);
    const updateTab = () => setTabVisible(!document.hidden);
    updateMotion();
    updateTab();
    query.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateTab);
    return () => {
      query.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateTab);
    };
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
    }, { threshold: 0.15 });
    if (rootRef.current) observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || !tabVisible || focused || paused || reduced) return;
    const timer = window.setTimeout(() => {
      setActive((current) => wrap(current + 1));
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [active, visible, tabVisible, focused, paused, reduced]);

  function onPointerDown(event) {
    dragged.current = false;
    if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
    pointer.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event) {
    if (!pointer.current) return;
    const dx = event.clientX - pointer.current.x;
    const dy = event.clientY - pointer.current.y;
    pointer.current = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      dragged.current = true;
      step(dx < 0 ? 1 : -1);
    }
  }

  function onPreviewClick(event, index) {
    if (dragged.current && event.detail !== 0) {
      dragged.current = false;
      return;
    }
    setActive(index);
  }

  return (
    <div
      ref={rootRef}
      className="lcqc-heritage-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Explore Las Casas Quezon City in photographs"
      onFocusCapture={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          step(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          step(1);
        }
      }}
    >
      <div
        className="lcqc-heritage-stage"
        aria-live="off"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { pointer.current = null; }}
      >
        {images.map((item, index) => {
          let offset = wrap(index - active);
          if (offset > count / 2) offset -= count;
          if (Math.abs(offset) > 2) return null;
          const hidden = Math.abs(offset) > 1;
          return (
            <button
              key={item.src}
              type="button"
              className={`lcqc-heritage-slide slot-${offset + 2}`}
              disabled={hidden || offset === 0}
              tabIndex={hidden || offset === 0 ? -1 : 0}
              aria-hidden={hidden ? true : undefined}
              aria-label={`Show photograph ${index + 1}: ${item.alt}`}
              onClick={(event) => onPreviewClick(event, index)}
            >
              <img src={item.src} alt={item.alt}
                loading="lazy" decoding="async" draggable="false" />
            </button>
          );
        })}
      </div>

      <div className="lcqc-heritage-controls">
        <button type="button" className="lcqc-heritage-arrow"
          aria-label="Previous photograph" onClick={() => step(-1)}>
          <span aria-hidden="true">&larr;</span>
        </button>
        <div className="lcqc-heritage-dots" aria-label="Select photograph">
          {images.map((item, index) => (
            <button key={item.src} type="button"
              className={index === active ? "is-current" : ""}
              aria-label={`Show photograph ${index + 1}`}
              aria-current={index === active ? "true" : undefined}
              onClick={() => setActive(index)}
            />
          ))}
        </div>
        <button type="button" className="lcqc-heritage-arrow"
          aria-label="Next photograph" onClick={() => step(1)}>
          <span aria-hidden="true">&rarr;</span>
        </button>
        {!reduced && (
          <button className="lcqc-heritage-pause" type="button"
            aria-label={paused ? "Resume automatic slideshow" : "Pause automatic slideshow"}
            onClick={() => setPaused((value) => !value)}>
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </div>
    </div>
  );
}

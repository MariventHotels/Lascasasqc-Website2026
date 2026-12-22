import { useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import "./CinematicPageHero.css";

export default function CinematicPageHero({ video, poster, children }) {
  const location = useLocation();
  const heroRef = useRef(null);
  const videoRef = useRef(null);
  const [allowed, setAllowed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [entered, setEntered] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = navigator.connection;
    const update = () => setAllowed(!motion.matches && !connection?.saveData);
    const updateTab = () => setTabVisible(!document.hidden);
    update();
    updateTab();
    motion.addEventListener("change", update);
    connection?.addEventListener?.("change", update);
    document.addEventListener("visibilitychange", updateTab);
    return () => {
      motion.removeEventListener("change", update);
      connection?.removeEventListener?.("change", update);
      document.removeEventListener("visibilitychange", updateTab);
    };
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      setEntered(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setEntered(true);
    }, { threshold: 0.05 });
    if (heroRef.current) observer.observe(heroRef.current);
    return () => observer.disconnect();
  }, []);

  const loadVideo = allowed && entered && !failed;

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (visible && tabVisible) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [loadVideo, visible, tabVisible]);


  return (
    <header className="lcqc-cinematic-page-hero" ref={heroRef}>
      <img className="lcqc-cinematic-poster" src={poster}
        alt="" aria-hidden="true" fetchPriority="high" />
      {loadVideo && (
        <video ref={videoRef}
          className={`lcqc-cinematic-video${ready ? " is-ready" : ""}`}
          src={video}
          poster={poster}
          muted loop playsInline preload="none"
          aria-hidden="true" tabIndex={-1}
          onPlaying={() => setReady(true)}
          onError={() => setFailed(true)}
        />
      )}
      <div className="lcqc-cinematic-content" key={location.pathname + location.search}>{children}</div>
    </header>
  );
}

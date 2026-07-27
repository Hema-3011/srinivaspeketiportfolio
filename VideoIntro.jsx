'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import styles from './VideoIntro.module.css';

// Three.js touches window/canvas — load client-side only, no SSR mismatch.
const CinematicLayer = dynamic(() => import('./CinematicLayer'), {
  ssr: false,
});

const VIDEO_SRC = '/videos/hero-talking-head.mp4';

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M8 5.5v13l11-6.5-11-6.5z" fill="currentColor" stroke="none" />
    </svg>
  );
}
function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="7" y="5.5" width="3.4" height="13" fill="currentColor" stroke="none" />
      <rect x="13.6" y="5.5" width="3.4" height="13" fill="currentColor" stroke="none" />
    </svg>
  );
}
function MuteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
      <line x1="16" y1="9" x2="21" y2="15" strokeLinecap="round" />
      <line x1="21" y1="9" x2="16" y2="15" strokeLinecap="round" />
    </svg>
  );
}
function UnmuteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
      <path d="M16.5 8.5a5 5 0 0 1 0 7" strokeLinecap="round" />
      <path d="M19 6a8.5 8.5 0 0 1 0 12" strokeLinecap="round" />
    </svg>
  );
}

/**
 * VideoIntro
 * Fullscreen cinematic hero. Talking-head video foreground + blurred
 * ambient duplicate + Three.js bokeh layer + gradient overlays + GSAP
 * entrance sequence + glassmorphism transport controls.
 *
 * Props:
 *  - name: { first, last }
 *  - tagline: string (small uppercase eyebrow)
 *  - subtitle: string (role / description)
 *  - nextSectionId: string (id of the section to scroll to)
 */
export default function VideoIntro({
  name = { first: 'Ariel', last: 'Moreno' },
  tagline = 'Director · Motion Designer · Storyteller',
  subtitle = 'I build cinematic identities for brands and creators — where performance, motion, and story meet on screen.',
  nextSectionId = 'work',
}) {
  const heroRef = useRef(null);
  const foregroundVideoRef = useRef(null);
  const ambientVideoRef = useRef(null);
  const tlRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [hintVisible, setHintVisible] = useState(true);

  // ---- Load / entrance sequence -----------------------------------------
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    // Mark loaded once the foreground video can play — drives the CSS
    // rack-focus transition (blur -> sharp, scale down, fade up).
    const video = foregroundVideoRef.current;
    const markLoaded = () => setLoaded(true);

    if (video && video.readyState >= 3) {
      markLoaded();
    } else if (video) {
      video.addEventListener('canplaythrough', markLoaded, { once: true });
    }

    return () => {
      if (video) video.removeEventListener('canplaythrough', markLoaded);
    };
  }, []);

  // ---- GSAP entrance for text content (staggered, on top of the CSS
  //      rack-focus reveal) ------------------------------------------------
  useEffect(() => {
    if (!loaded) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.15 });
      tlRef.current = tl;

      tl.from(`.${styles.tagline}`, {
        opacity: 0,
        y: 14,
        duration: 0.8,
        ease: 'power3.out',
      })
        .from(
          `.${styles.nameStack} span`,
          {
            opacity: 0,
            y: 46,
            duration: 1.1,
            ease: 'power4.out',
            stagger: 0.12,
          },
          '-=0.45'
        )
        .from(
          `.${styles.subtitle}`,
          { opacity: 0, y: 16, duration: 0.9, ease: 'power3.out' },
          '-=0.6'
        )
        .from(
          `.${styles.scrollIndicator}`,
          { opacity: 0, y: 10, duration: 0.7, ease: 'power2.out' },
          '-=0.4'
        );
    }, heroRef);

    return () => ctx.revert();
  }, [loaded]);

  // ---- Auto-hide the "tap for sound" hint --------------------------------
  useEffect(() => {
    const timer = setTimeout(() => setHintVisible(false), 5200);
    return () => clearTimeout(timer);
  }, []);

  // ---- Transport controls -------------------------------------------------
  const togglePlay = useCallback(() => {
    const fg = foregroundVideoRef.current;
    const amb = ambientVideoRef.current;
    if (!fg) return;
    if (fg.paused) {
      fg.play();
      amb?.play();
      setIsPlaying(true);
    } else {
      fg.pause();
      amb?.pause();
      setIsPlaying(false);
    }
  }, []);

  const toggleMute = useCallback(() => {
    const fg = foregroundVideoRef.current;
    if (!fg) return;
    fg.muted = !fg.muted;
    setIsMuted(fg.muted);
    setHintVisible(false);
  }, []);

  const scrollToNext = useCallback(() => {
    const target = document.getElementById(nextSectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
    }
  }, [nextSectionId]);

  return (
    <section
      ref={heroRef}
      className={`${styles.hero} ${loaded ? styles.loaded : ''}`}
      aria-label={`${name.first} ${name.last} — intro`}
    >
      {/* Blurred ambient duplicate — sets the atmosphere / color field */}
      <div className={styles.ambientLayer}>
        <video
          ref={ambientVideoRef}
          className={styles.ambientVideo}
          src={VIDEO_SRC}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>

      {/* Foreground talking-head video */}
      <div className={styles.videoStage}>
        <video
          ref={foregroundVideoRef}
          className={styles.videoForeground}
          src={VIDEO_SRC}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          preload="auto"
        />
      </div>

      {/* Three.js floating bokeh / particle atmosphere */}
      <CinematicLayer className={styles.threeLayer} />

      {/* Cinematic gradient overlays for legibility */}
      <div className={styles.gradientOverlay} />

      {/* Transport controls */}
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.glassButton}
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
        >
          {isPlaying ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button
          type="button"
          className={styles.glassButton}
          onClick={toggleMute}
          aria-label={isMuted ? 'Unmute video' : 'Mute video'}
        >
          {isMuted ? <MuteIcon /> : <UnmuteIcon />}
        </button>
      </div>

      {/* Sound hint badge */}
      {hintVisible && (
        <div className={`${styles.soundHint} ${!hintVisible ? styles.hidden : ''}`}>
          <span className={styles.hintDot} />
          Tap for sound
        </div>
      )}

      {/* Landing content */}
      <div className={styles.content}>
        <p className={styles.tagline}>{tagline}</p>
        <h1 className={styles.nameStack}>
          <span>{name.first}</span>
          <span className={styles.last}>{name.last}</span>
        </h1>
        <p className={styles.subtitle}>{subtitle}</p>
      </div>

      {/* Scroll indicator */}
      <button
        type="button"
        className={styles.scrollIndicator}
        onClick={scrollToNext}
        aria-label="Scroll to next section"
      >
        Scroll
        <span className={styles.scrollTrack}>
          <span className={styles.scrollPulse} />
        </span>
      </button>
    </section>
  );
}

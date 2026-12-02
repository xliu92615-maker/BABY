import React, { useEffect, useRef, useState } from 'react';
import { createEarthIntroScene, type EarthIntroController } from './intro/earthIntroScene';

const CHINESE_TITLE_CHARS = Array.from('國際教育發展團隊');
const ENGLISH_TITLE_CHARS = Array.from('Global Edu');
const SLOGAN_CHARS = Array.from('一起探索更大的世界');

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(x: number): number {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Animated 2D-canvas shaded sphere fallback if a browser blocks WebGL.
 * Follows the exact same 6-act 8-second choreography (zoom, rotation, surface light orbit, lift).
 */
function FallbackGlobe({ elapsedSec }: { elapsedSec: number }) {
  // Compute transform matching the 3D choreography
  let scale = 1;
  let translateYPercent = 0;
  let opacity = 1;

  if (elapsedSec < 1.5) {
    const p1 = easeOutCubic(elapsedSec / 1.5);
    scale = 0.32 + (1.0 - 0.32) * p1;
    opacity = clamp01(elapsedSec / 0.25);
  } else if (elapsedSec < 3.0) {
    scale = 1.0;
    translateYPercent = 0;
  } else if (elapsedSec < 3.95) {
    const p3 = easeInOutCubic((elapsedSec - 3.0) / 0.95);
    scale = 1.0 + (0.64 - 1.0) * p3;
    translateYPercent = -28 * p3;
  } else if (elapsedSec < 7.0) {
    scale = 0.64;
    translateYPercent = -28;
  } else {
    const p6 = easeInOutCubic((elapsedSec - 7.0) / 0.82);
    scale = 0.64 * (1 - 0.18 * p6);
    translateYPercent = -28;
    opacity = 1 - p6;
  }

  const spinOffset = (elapsedSec * 22) % 100;
  const orbitP = elapsedSec >= 1.48 && elapsedSec <= 3.05 ? easeInOutCubic((elapsedSec - 1.48) / 1.42) : -1;

  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none"
      style={{ opacity }}
    >
      <div
        className="relative w-56 h-56 sm:w-72 sm:h-72 rounded-full"
        style={{
          transform: `translate3d(0, ${translateYPercent}vh, 0) scale(${scale})`,
          boxShadow:
            '0 0 42px rgba(100, 178, 255, 0.28), inset -28px -22px 46px rgba(4, 16, 36, 0.88), inset 16px 14px 32px rgba(155, 208, 255, 0.28)',
          background:
            'radial-gradient(circle at 34% 30%, #1F5CA8 0%, #0E356B 52%, #061835 100%)',
          overflow: 'hidden',
        }}
      >
        {/* Scrolling continent silhouettes */}
        <svg
          viewBox="0 0 400 200"
          className="absolute inset-0 w-[200%] h-full opacity-80"
          style={{ transform: `translateX(-${spinOffset * 0.5}%)` }}
        >
          <g fill="#D5E9FF" fillOpacity="0.88">
            <path d="M35,55 Q58,36 88,48 Q106,64 92,86 Q72,96 54,82 Z" />
            <path d="M98,108 Q122,114 128,144 Q116,172 100,158 Q92,132 98,108 Z" />
            <path d="M172,44 Q212,32 254,48 Q272,72 246,96 Q216,94 188,80 Z" />
            <path d="M188,92 Q216,94 226,124 Q212,158 190,148 Q176,120 188,92 Z" />
            <path d="M276,118 Q304,116 314,138 Q296,154 274,142 Z" />
            <path d="M235,55 Q258,36 288,48 Q306,64 292,86 Q272,96 254,82 Z" />
          </g>
        </svg>

        {/* Soft atmospheric rim sheen */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            boxShadow: 'inset 0 0 22px rgba(128, 198, 255, 0.45)',
          }}
        />

        {/* Act 2 orbital light dot & arc */}
        {orbitP >= 0 && (
          <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full">
            <path
              d="M 32 132 Q 102 68 168 62"
              fill="none"
              stroke="#92CEFF"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="180"
              strokeDashoffset={180 * (1 - orbitP)}
              opacity={0.85}
            />
          </svg>
        )}
      </div>
    </div>
  );
}

export default function IntroAnimation() {
  const [isVisible, setIsVisible] = useState(true);
  const [useFallback, setUseFallback] = useState(false);
  const [fallbackElapsed, setFallbackElapsed] = useState(0);

  // Unified timeline milestone state synced directly to master rAF clock
  const [cnCount, setCnCount] = useState(0);
  const [enCount, setEnCount] = useState(0);
  const [sloganCount, setSloganCount] = useState(0);
  const [isTextExiting, setIsTextExiting] = useState(false);
  const [isOverlayFading, setIsOverlayFading] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let controller: EarthIntroController | null = null;
    let fallbackActive = false;

    if (canvasMountRef.current) {
      try {
        controller = createEarthIntroScene(canvasMountRef.current);
      } catch {
        controller = null;
      }
    }

    if (!controller) {
      fallbackActive = true;
      setUseFallback(true);
    }

    const startMs = performance.now();
    let rafId = 0;
    let afterDrawTimer = 0;
    let unmounted = false;

    let lastCn = 0;
    let lastEn = 0;
    let lastSlogan = 0;
    let textExited = false;
    let overlayFaded = false;

    const tick = (now: number) => {
      if (unmounted) return;

      const elapsedSec = (now - startMs) / 1000;

      // Render 3D Earth (or update animated fallback globe)
      if (controller) {
        controller.renderAt(Math.min(elapsedSec, 8.0));
      } else if (fallbackActive) {
        setFallbackElapsed(Math.min(elapsedSec, 8.0));
      }

      // Act 3 (3.32s - 4.02s): Chinese brand name character-by-character after Earth rises
      if (elapsedSec >= 3.32 && lastCn < CHINESE_TITLE_CHARS.length) {
        const nextCn = Math.min(
          CHINESE_TITLE_CHARS.length,
          Math.floor((elapsedSec - 3.32) / 0.088) + 1
        );
        if (nextCn !== lastCn) {
          lastCn = nextCn;
          setCnCount(nextCn);
        }
      }

      // Act 3 (4.08s - 4.52s): English brand name letter-by-letter after Chinese
      if (elapsedSec >= 4.08 && lastEn < ENGLISH_TITLE_CHARS.length) {
        const nextEn = Math.min(
          ENGLISH_TITLE_CHARS.length,
          Math.floor((elapsedSec - 4.08) / 0.044) + 1
        );
        if (nextEn !== lastEn) {
          lastEn = nextEn;
          setEnCount(nextEn);
        }
      }

      // Act 4 (4.68s - 5.45s): Slogan rises gently character-by-character last
      if (elapsedSec >= 4.68 && lastSlogan < SLOGAN_CHARS.length) {
        const nextSlogan = Math.min(
          SLOGAN_CHARS.length,
          Math.floor((elapsedSec - 4.68) / 0.082) + 1
        );
        if (nextSlogan !== lastSlogan) {
          lastSlogan = nextSlogan;
          setSloganCount(nextSlogan);
        }
      }

      // Act 6 (7.0s - 8.0s): Smooth fade out of typography, Earth, and overlay
      if (elapsedSec >= 7.0 && !textExited) {
        textExited = true;
        setIsTextExiting(true);
      }

      if (elapsedSec >= 7.15 && !overlayFaded) {
        overlayFaded = true;
        setIsOverlayFading(true);
      }

      if (elapsedSec >= 8.05) {
        setIsVisible(false);
        return;
      }

      if (controller?.isSoftwareRenderer) {
        afterDrawTimer = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 28);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      unmounted = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (afterDrawTimer) window.clearTimeout(afterDrawTimer);
      controller?.dispose();
    };
  }, []);

  if (!isVisible) {
    return null;
  }

  return (
    <div
      id="global-edu-intro-overlay"
      aria-hidden="true"
      className={`fixed inset-0 z-[99999] bg-[#071D3A] overflow-hidden select-none transition-opacity duration-[850ms] ease-in-out ${
        isOverlayFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Isolated WebGL mount for the 3D Earth hero */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Animated fallback globe if WebGL is unavailable */}
      {useFallback && <FallbackGlobe elapsedSec={fallbackElapsed} />}

      {/* Brand typography anchored cleanly beneath upper-center 3D Earth */}
      <div
        className={`absolute inset-x-0 top-[53%] sm:top-[54.5%] px-5 sm:px-8 flex flex-col items-center text-center pointer-events-none transition-all duration-[620ms] ease-out ${
          isTextExiting ? 'opacity-0 -translate-y-1.5' : 'opacity-100 translate-y-0'
        }`}
      >
        {/* Act 3 Line 1: 國際教育發展團隊 */}
        <h1 className="max-w-full flex flex-wrap justify-center items-center text-[24px] sm:text-4xl md:text-[42px] font-bold tracking-[0.1em] sm:tracking-[0.14em] leading-snug text-white [text-shadow:0_2px_18px_rgba(147,197,253,0.28)]">
          {CHINESE_TITLE_CHARS.map((char, idx) => {
            const shown = idx < cnCount;
            return (
              <span
                key={`cn-${idx}`}
                className={`inline-block transition-all duration-[420ms] ease-out ${
                  shown
                    ? 'opacity-100 translate-y-0 scale-100'
                    : 'opacity-0 translate-y-3 scale-90'
                }`}
              >
                {char}
              </span>
            );
          })}
        </h1>

        {/* Act 3 Line 2: Global Edu */}
        <p className="mt-1.5 sm:mt-2 flex flex-wrap justify-center items-center text-lg sm:text-2xl md:text-[28px] font-semibold tracking-[0.16em] sm:tracking-[0.2em] text-[#DCEBFF] [text-shadow:0_2px_14px_rgba(120,191,255,0.22)]">
          {ENGLISH_TITLE_CHARS.map((char, idx) => {
            const shown = idx < enCount;
            return (
              <span
                key={`en-${idx}`}
                className={`${
                  char === ' ' ? 'inline-block w-2 sm:w-2.5' : 'inline-block'
                } transition-all duration-[340ms] ease-out ${
                  shown
                    ? 'opacity-100 translate-y-0 scale-100'
                    : 'opacity-0 translate-y-2 scale-95'
                }`}
              >
                {char === ' ' ? '\u00A0' : char}
              </span>
            );
          })}
        </p>

        {/* Act 4: 一起探索更大的世界 */}
        <p className="mt-3.5 sm:mt-5 flex flex-wrap justify-center items-center text-sm sm:text-lg md:text-xl font-medium tracking-[0.2em] sm:tracking-[0.24em] text-[#9CC2EC]">
          {SLOGAN_CHARS.map((char, idx) => {
            const shown = idx < sloganCount;
            return (
              <span
                key={`slogan-${idx}`}
                className={`inline-block transition-all duration-[440ms] ease-out ${
                  shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                }`}
              >
                {char}
              </span>
            );
          })}
        </p>
      </div>
    </div>
  );
}

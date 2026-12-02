import React, { useEffect, useRef, useState } from 'react';
import {
  createEarthIntroScene,
  INTRO_TOTAL_DURATION_SEC,
  type EarthIntroController,
} from './intro/earthIntroScene';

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
 * Animated crayon hand-drawn sphere fallback if WebGL is unavailable.
 * Follows the exact same 5.5-second 6-act choreography.
 */
function CrayonFallbackGlobe({ elapsedSec }: { elapsedSec: number }) {
  let scale = 1;
  let translateYPercent = 0;
  let wobbleDeg = 0;
  let opacity = 1;

  if (elapsedSec < 1.05) {
    const p1 = easeOutCubic(elapsedSec / 1.05);
    scale = 0.34 + (1.0 - 0.34) * p1;
    opacity = clamp01(elapsedSec / 0.2);
    wobbleDeg = Math.sin(elapsedSec * 7.5) * 3.2 * (1 - elapsedSec / 1.05);
  } else if (elapsedSec < 2.1) {
    scale = 1.0;
    translateYPercent = Math.sin((elapsedSec - 1.05) * 3.8) * 1.2;
    wobbleDeg = Math.sin((elapsedSec - 1.05) * 3.2) * 1.5;
  } else if (elapsedSec < 2.6) {
    const p3 = easeInOutCubic((elapsedSec - 2.1) / 0.5);
    scale = 1.0 + (0.64 - 1.0) * p3;
    translateYPercent = -28 * p3;
  } else if (elapsedSec < 4.75) {
    scale = 0.64;
    translateYPercent = -28 + Math.sin((elapsedSec - 2.6) * 2.1) * 0.8;
  } else {
    const p6 = easeInOutCubic((elapsedSec - 4.75) / 0.62);
    scale = 0.64 * (1 - 0.18 * p6);
    translateYPercent = -28;
    opacity = 1 - p6;
  }

  const spinOffset = (elapsedSec * 26) % 100;
  const orbitP =
    elapsedSec >= 1.02 && elapsedSec <= 2.18
      ? easeInOutCubic((elapsedSec - 1.02) / 1.02)
      : -1;

  return (
    <div
      className="absolute inset-0 flex items-center justify-center pointer-events-none"
      style={{ opacity }}
    >
      <div
        className="relative w-56 h-56 sm:w-72 sm:h-72 rounded-full"
        style={{
          transform: `translate3d(0, ${translateYPercent}vh, 0) scale(${scale}) rotate(${wobbleDeg}deg)`,
          border: '3px dashed rgba(203, 228, 255, 0.72)',
          boxShadow: 'inset -20px -16px 36px rgba(10, 32, 66, 0.58)',
          background:
            'radial-gradient(circle at 35% 32%, #5293D3 0%, #346AA8 55%, #234C82 100%)',
          overflow: 'hidden',
        }}
      >
        <svg
          viewBox="0 0 400 200"
          className="absolute inset-0 w-[200%] h-full opacity-90"
          style={{ transform: `translateX(-${spinOffset * 0.5}%)` }}
        >
          <g fill="#A6D97C" stroke="#467F54" strokeWidth="2.5" strokeLinejoin="round">
            <path d="M35,55 Q58,36 88,48 Q106,64 92,86 Q72,96 54,82 Z" />
            <path d="M98,108 Q122,114 128,144 Q116,172 100,158 Q92,132 98,108 Z" />
            <path d="M172,44 Q212,32 254,48 Q272,72 246,96 Q216,94 188,80 Z" />
            <path d="M188,92 Q216,94 226,124 Q212,158 190,148 Q176,120 188,92 Z" />
            <path d="M276,118 Q304,116 314,138 Q296,154 274,142 Z" />
            <path d="M235,55 Q258,36 288,48 Q306,64 292,86 Q272,96 254,82 Z" />
          </g>
        </svg>

        {orbitP >= 0 && (
          <svg viewBox="0 0 200 200" className="absolute inset-0 w-full h-full">
            <path
              d="M 32 132 Q 102 68 168 62"
              fill="none"
              stroke="#FFF0B2"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="8 8"
              opacity={0.9}
            />
            <polygon
              points="0,-10 3,-3 10,-3 4,2 6,9 0,5 -6,9 -4,2 -10,-3 -3,-3"
              fill="#FFE484"
              stroke="#F4B942"
              strokeWidth="1.5"
              transform={`translate(${32 + 136 * orbitP}, ${132 - 70 * orbitP})`}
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

  // Unified timeline milestone state synced directly to master 5.5s rAF clock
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

      // Render crayon 3D Earth (or animated crayon fallback)
      if (controller) {
        controller.renderAt(Math.min(elapsedSec, INTRO_TOTAL_DURATION_SEC));
      } else if (fallbackActive) {
        setFallbackElapsed(Math.min(elapsedSec, INTRO_TOTAL_DURATION_SEC));
      }

      // Act 3 (2.28s - 2.76s): Chinese brand name character-by-character
      if (elapsedSec >= 2.28 && lastCn < CHINESE_TITLE_CHARS.length) {
        const nextCn = Math.min(
          CHINESE_TITLE_CHARS.length,
          Math.floor((elapsedSec - 2.28) / 0.06) + 1
        );
        if (nextCn !== lastCn) {
          lastCn = nextCn;
          setCnCount(nextCn);
        }
      }

      // Act 3 (2.80s - 3.16s): Global Edu letter-by-letter after Chinese
      if (elapsedSec >= 2.8 && lastEn < ENGLISH_TITLE_CHARS.length) {
        const nextEn = Math.min(
          ENGLISH_TITLE_CHARS.length,
          Math.floor((elapsedSec - 2.8) / 0.036) + 1
        );
        if (nextEn !== lastEn) {
          lastEn = nextEn;
          setEnCount(nextEn);
        }
      }

      // Act 4 (3.26s - 3.82s): 一起探索更大的世界 character-by-character last
      if (elapsedSec >= 3.26 && lastSlogan < SLOGAN_CHARS.length) {
        const nextSlogan = Math.min(
          SLOGAN_CHARS.length,
          Math.floor((elapsedSec - 3.26) / 0.062) + 1
        );
        if (nextSlogan !== lastSlogan) {
          lastSlogan = nextSlogan;
          setSloganCount(nextSlogan);
        }
      }

      // Act 6 (4.75s - 5.50s): Smooth fade out of typography, Earth, and overlay
      if (elapsedSec >= 4.75 && !textExited) {
        textExited = true;
        setIsTextExiting(true);
      }

      if (elapsedSec >= 4.85 && !overlayFaded) {
        overlayFaded = true;
        setIsOverlayFading(true);
      }

      if (elapsedSec >= 5.52) {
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
      className={`fixed inset-0 z-[99999] bg-[#071D3A] overflow-hidden select-none transition-opacity duration-[650ms] ease-in-out ${
        isOverlayFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Isolated WebGL mount for the crayon 3D Earth hero */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Animated crayon fallback globe if WebGL is unavailable */}
      {useFallback && <CrayonFallbackGlobe elapsedSec={fallbackElapsed} />}

      {/* Brand typography anchored cleanly beneath upper-center Earth */}
      <div
        className={`absolute inset-x-0 top-[53%] sm:top-[54.5%] px-5 sm:px-8 flex flex-col items-center text-center pointer-events-none transition-all duration-[460ms] ease-out ${
          isTextExiting ? 'opacity-0 -translate-y-1.5' : 'opacity-100 translate-y-0'
        }`}
      >
        {/* Act 3 Line 1: 國際教育發展團隊 */}
        <h1 className="max-w-full flex flex-wrap justify-center items-center text-[24px] sm:text-4xl md:text-[42px] font-bold tracking-[0.1em] sm:tracking-[0.14em] leading-snug text-[#FFFDF7] [text-shadow:0_2px_10px_rgba(7,29,58,0.65)]">
          {CHINESE_TITLE_CHARS.map((char, idx) => {
            const shown = idx < cnCount;
            return (
              <span
                key={`cn-${idx}`}
                className={`inline-block transition-all duration-[320ms] ease-out ${
                  shown
                    ? 'opacity-100 translate-y-0 scale-100 rotate-0'
                    : 'opacity-0 translate-y-2.5 scale-90 -rotate-2'
                }`}
              >
                {char}
              </span>
            );
          })}
        </h1>

        {/* Act 3 Line 2: Global Edu */}
        <p className="mt-1.5 sm:mt-2 flex flex-wrap justify-center items-center text-lg sm:text-2xl md:text-[28px] font-semibold tracking-[0.16em] sm:tracking-[0.2em] text-[#DCEEFF] [text-shadow:0_2px_8px_rgba(7,29,58,0.55)]">
          {ENGLISH_TITLE_CHARS.map((char, idx) => {
            const shown = idx < enCount;
            return (
              <span
                key={`en-${idx}`}
                className={`${
                  char === ' ' ? 'inline-block w-2 sm:w-2.5' : 'inline-block'
                } transition-all duration-[280ms] ease-out ${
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
        <p className="mt-3.5 sm:mt-5 flex flex-wrap justify-center items-center text-sm sm:text-lg md:text-xl font-medium tracking-[0.2em] sm:tracking-[0.24em] text-[#A8CCF0]">
          {SLOGAN_CHARS.map((char, idx) => {
            const shown = idx < sloganCount;
            return (
              <span
                key={`slogan-${idx}`}
                className={`inline-block transition-all duration-[340ms] ease-out ${
                  shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3.5'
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

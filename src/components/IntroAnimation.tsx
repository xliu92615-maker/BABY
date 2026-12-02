import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { createEarthIntroScene, type EarthIntroController } from './intro/earthIntroScene';

const CHINESE_TITLE_CHARS = Array.from('國際教育發展團隊');
const ENGLISH_TITLE_CHARS = Array.from('Global Edu');
const SLOGAN_CHARS = Array.from('一起探索更大的世界');

export default function IntroAnimation() {
  const [isVisible, setIsVisible] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (shouldReduceMotion) {
      const exitTimer = window.setTimeout(() => {
        setIsExiting(true);
        setIsVisible(false);
      }, 1200);
      return () => window.clearTimeout(exitTimer);
    }

    let controller: EarthIntroController | null = null;
    if (canvasMountRef.current) {
      controller = createEarthIntroScene(canvasMountRef.current);
    }

    // Act 6 (7.0s - 8.0s): Earth & typography fade smoothly, then overlay reveals site
    const textFadeTimer = window.setTimeout(() => {
      setIsExiting(true);
    }, 7000);

    const overlayExitTimer = window.setTimeout(() => {
      setIsVisible(false);
    }, 7150);

    return () => {
      window.clearTimeout(textFadeTimer);
      window.clearTimeout(overlayExitTimer);
      controller?.dispose();
    };
  }, [shouldReduceMotion]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="global-edu-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transitionEnd: { pointerEvents: 'none' } }}
          transition={{
            duration: shouldReduceMotion ? 0.35 : 0.85,
            ease: [0.4, 0, 0.2, 1],
          }}
          className={`fixed inset-0 z-[99999] bg-[#071D3A] overflow-hidden select-none ${
            isExiting ? 'pointer-events-none' : ''
          }`}
          aria-hidden="true"
        >
          {shouldReduceMotion ? (
            <div className="w-full h-full flex flex-col items-center justify-center px-6 text-center">
              <h1 className="text-2xl sm:text-4xl md:text-[42px] font-bold tracking-[0.08em] text-white">
                國際教育發展團隊
              </h1>
              <p className="mt-1.5 text-lg sm:text-2xl font-semibold tracking-[0.18em] text-[#DCEBFF]">
                Global Edu
              </p>
              <p className="mt-4 text-sm sm:text-lg font-medium tracking-[0.2em] text-[#9CC2EC]">
                一起探索更大的世界
              </p>
            </div>
          ) : (
            <>
              {/* Isolated WebGL mount for the 3D Earth hero */}
              <div
                ref={canvasMountRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
              />

              {/* Brand typography anchored cleanly beneath upper-center Earth */}
              <motion.div
                initial={{ opacity: 1, y: 0 }}
                animate={isExiting ? { opacity: 0, y: -6 } : { opacity: 1, y: 0 }}
                transition={{ duration: 0.62, ease: [0.4, 0, 0.2, 1] }}
                className="absolute inset-x-0 top-[53%] sm:top-[54.5%] px-5 sm:px-8 flex flex-col items-center text-center pointer-events-none"
              >
                {/* Act 3 Line 1: 國際教育發展團隊 */}
                <h1 className="max-w-full flex flex-wrap justify-center items-center text-[24px] sm:text-4xl md:text-[42px] font-bold tracking-[0.1em] sm:tracking-[0.14em] leading-snug text-white [text-shadow:0_2px_18px_rgba(147,197,253,0.28)]">
                  {CHINESE_TITLE_CHARS.map((char, idx) => (
                    <motion.span
                      key={`cn-${idx}`}
                      initial={{ opacity: 0, y: 12, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        delay: 3.05 + idx * 0.088,
                        duration: 0.42,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="inline-block"
                    >
                      {char}
                    </motion.span>
                  ))}
                </h1>

                {/* Act 3 Line 2: Global Edu */}
                <p className="mt-1.5 sm:mt-2 flex flex-wrap justify-center items-center text-lg sm:text-2xl md:text-[28px] font-semibold tracking-[0.16em] sm:tracking-[0.2em] text-[#DCEBFF] [text-shadow:0_2px_14px_rgba(120,191,255,0.22)]">
                  {ENGLISH_TITLE_CHARS.map((char, idx) => (
                    <motion.span
                      key={`en-${idx}`}
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        delay: 3.92 + idx * 0.045,
                        duration: 0.34,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className={char === ' ' ? 'inline-block w-2 sm:w-2.5' : 'inline-block'}
                    >
                      {char === ' ' ? '\u00A0' : char}
                    </motion.span>
                  ))}
                </p>

                {/* Act 4: 一起探索更大的世界 */}
                <p className="mt-3.5 sm:mt-5 flex flex-wrap justify-center items-center text-sm sm:text-lg md:text-xl font-medium tracking-[0.2em] sm:tracking-[0.24em] text-[#9CC2EC]">
                  {SLOGAN_CHARS.map((char, idx) => (
                    <motion.span
                      key={`slogan-${idx}`}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: 4.65 + idx * 0.068,
                        duration: 0.44,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="inline-block"
                    >
                      {char}
                    </motion.span>
                  ))}
                </p>
              </motion.div>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

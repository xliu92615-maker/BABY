import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

export default function IntroAnimation() {
  const [isVisible, setIsVisible] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const holdDuration = shouldReduceMotion ? 600 : 1750;
    const timer = window.setTimeout(() => {
      setIsVisible(false);
    }, holdDuration);

    return () => window.clearTimeout(timer);
  }, [shouldReduceMotion]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="intro-screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transitionEnd: { pointerEvents: 'none' } }}
          transition={{ duration: shouldReduceMotion ? 0.25 : 0.5, ease: 'easeInOut' }}
          className="fixed inset-0 z-[99999] bg-[#071D3A] flex flex-col items-center justify-center px-6 text-center select-none"
          aria-hidden="true"
        >
          <div className="max-w-4xl mx-auto flex flex-col items-center justify-center">
            <motion.h1
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: shouldReduceMotion ? 0 : 0.1,
                duration: shouldReduceMotion ? 0.2 : 0.6,
                ease: 'easeOut',
              }}
              className="text-2xl sm:text-4xl md:text-[42px] font-bold tracking-[0.06em] sm:tracking-[0.08em] leading-snug text-white"
            >
              國際教育發展團隊Global Edu
            </motion.h1>

            <motion.p
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: shouldReduceMotion ? 0 : 0.45,
                duration: shouldReduceMotion ? 0.2 : 0.6,
                ease: 'easeOut',
              }}
              className="mt-3 sm:mt-4 text-sm sm:text-lg md:text-xl font-medium tracking-[0.18em] sm:tracking-[0.22em] text-[#9CC2EC]"
            >
              一起探索更大的世界
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

function resetScrollPositions() {
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  } catch {
    window.scrollTo(0, 0);
  }

  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;

  const root = document.getElementById('root');
  if (root) {
    root.scrollTop = 0;
  }

  const main = document.querySelector('main');
  if (main) {
    main.scrollTop = 0;
  }
}

export default function ScrollToTop() {
  const { pathname, search, key } = useLocation();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useLayoutEffect(() => {
    resetScrollPositions();
    const rafId = window.requestAnimationFrame(() => {
      resetScrollPositions();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname, search, key]);

  return null;
}

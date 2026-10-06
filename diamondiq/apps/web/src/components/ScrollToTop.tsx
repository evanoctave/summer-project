import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Routers keep the old scroll position; a new page should start at the top. */
export default function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

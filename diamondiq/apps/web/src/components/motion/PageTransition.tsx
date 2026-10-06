import { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Re-mounts its subtree on every route change so the page plays its enter
 * animation. Exit animations are deliberately skipped: they'd hold the old
 * page on screen while the new data loads.
 */
export default function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="page-enter">
      {children}
    </div>
  );
}

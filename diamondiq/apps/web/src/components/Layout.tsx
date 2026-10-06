import { ReactNode } from 'react';
import BottomNav from './BottomNav';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-ink font-sans pb-16 md:pb-0">
      {children}
      <BottomNav />
    </div>
  );
}

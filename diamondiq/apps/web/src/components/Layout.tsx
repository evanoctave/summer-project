import { ReactNode } from 'react';
import BottomNav from './BottomNav';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div
      className="min-h-screen bg-canvas text-ink font-sans pb-14 sm:pb-0">
        {children}
        <BottomNav />
      </div>
  )
}
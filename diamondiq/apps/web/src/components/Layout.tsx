import { ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-ink font-sans">
      {children}
    </div>
  );
}

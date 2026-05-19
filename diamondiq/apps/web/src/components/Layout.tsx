import { ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface-900 text-gray-100 font-sans">
      {children}
    </div>
  );
}

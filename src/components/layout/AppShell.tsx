import type { ReactNode } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';
import { MobileNav } from '@/components/layout/MobileNav';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Sidebar />
      <div className="md:pl-[72px]">
        <Navbar />
        <main className="mx-auto max-w-[1600px] px-3 pb-24 pt-5 sm:px-6 md:pb-12">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}

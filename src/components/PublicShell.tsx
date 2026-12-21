'use client';

import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { AgeGate } from './AgeGate';

const AUTH_ROUTES = ['/login', '/signup', '/forgot-password', '/admin', '/dashboard'];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuth = AUTH_ROUTES.some((route) => pathname.startsWith(route));

  if (isAuth) {
    return <main>{children}</main>;
  }

  return (
    <>
      <Suspense fallback={null}>
        <Navbar />
      </Suspense>
      <main className="main-shell">{children}</main>
      <Footer />
      <AgeGate />
    </>
  );
}

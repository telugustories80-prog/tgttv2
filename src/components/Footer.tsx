'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Grid, Home, Instagram, Plus, User, Users } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/amplify';

export function Footer() {
  const pathname = usePathname();

  return (
    <>
      <footer className="site-footer">
        <div className="site-footer-inner">
          <div>
            <Link href="/" className="brand footer-brand">
              <img src="/assets/img/logo.svg" alt={SITE_CONFIG.appName} style={{ height: 48, width: 'auto' }} />
            </Link>
            <p className="footer-blurb">
              {SITE_CONFIG.adminNotice} Managed by a <strong>{SITE_CONFIG.adminAge}-year-old</strong> — not the previous admin.
            </p>
            <a className="footer-ig" href={SITE_CONFIG.instagramUrl} target="_blank" rel="noopener noreferrer">
              <Instagram size={16} /> {SITE_CONFIG.instagramHandle}
            </a>
          </div>
          <div>
            <h2>Platform</h2>
            <Link href="/">Discover</Link>
            <Link href="/authors">Authors</Link>
            <Link href="/categories">Categories</Link>
            <Link href="/about">About</Link>
            <Link href="/dashboard">Workspace</Link>
          </div>
          <div>
            <h2>Account</h2>
            <Link href="/login">Login</Link>
            <Link href="/signup">Sign up</Link>
            <Link href="/contact">Contact</Link>
            <span className="footer-age-note">{SITE_CONFIG.minAge}+ stories site</span>
          </div>
          <p className="copyright">
            &copy; {new Date().getFullYear()} {SITE_CONFIG.appName}. {SITE_CONFIG.minAge}+ only.
          </p>
        </div>
      </footer>

      <nav className="mobile-bottom-dock" aria-label="Mobile Navigation">
        <Link href="/" className={`dock-link${pathname === '/' ? ' is-active' : ''}`}>
          <Home size={20} />
          <span>Discover</span>
        </Link>
        <Link href="/authors" className={`dock-link${pathname === '/authors' ? ' is-active' : ''}`}>
          <Users size={20} />
          <span>Authors</span>
        </Link>
        <Link href="/author" className="dock-fab" aria-label="Write story">
          <Plus size={22} />
        </Link>
        <Link href="/categories" className={`dock-link${pathname === '/categories' ? ' is-active' : ''}`}>
          <Grid size={20} />
          <span>Genres</span>
        </Link>
        <Link href="/dashboard" className={`dock-link${pathname === '/dashboard' ? ' is-active' : ''}`}>
          <User size={20} />
          <span>Account</span>
        </Link>
      </nav>
    </>
  );
}

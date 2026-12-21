'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/amplify';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [menuOpen, setMenuOpen] = useState(false);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/');
  };

  const links = [
    { href: '/', label: 'Discover' },
    { href: '/authors', label: 'Authors' },
    { href: '/categories', label: 'Categories' },
    { href: '/about', label: 'About' },
    { href: '/contact', label: 'Contact' },
  ];

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="brand" href="/" aria-label={`${SITE_CONFIG.appName} home`}>
          <img src="/assets/img/logo.svg" alt={SITE_CONFIG.appName} className="brand-logo-img" />
        </Link>

        <form className="nav-search" onSubmit={onSearch} role="search">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stories, genres, authors..."
            aria-label="Search stories"
          />
          <button type="submit" className="nav-search-btn" aria-label="Search">
            <Search size={15} />
          </button>
        </form>

        <button
          className="nav-toggle"
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className={`site-nav${menuOpen ? ' is-open' : ''}`} aria-label="Primary navigation">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/login" onClick={() => setMenuOpen(false)}>
            Login
          </Link>
          <Link className="btn-primary small" href="/signup" onClick={() => setMenuOpen(false)}>
            Sign up
          </Link>
        </nav>
      </div>
    </header>
  );
}

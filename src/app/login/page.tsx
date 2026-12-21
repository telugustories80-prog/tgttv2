'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, HelpCircle, KeyRound, LogIn, Mail } from 'lucide-react';
import { signIn } from 'aws-amplify/auth';
import { SITE_CONFIG } from '@/lib/amplify';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn({ username: email.trim(), password });
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Check your email and password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-ref-split">
      <aside className="auth-ref-media login-theme" aria-label="Artwork">
        <div className="auth-ref-media-overlay">
          <div className="auth-ref-media-copy">
            <h2>
              Read &amp; publish
              <br />
              stories
            </h2>
            <p>Discover original fiction, connect with writers, and keep your reading shelf in one place.</p>
          </div>
        </div>
      </aside>

      <div className="auth-ref-panel">
        <div className="auth-ref-topbar">
          <Link href="/" title={SITE_CONFIG.appName}>
            <img src="/assets/img/logo.svg" alt={SITE_CONFIG.appName} style={{ height: 48, width: 'auto' }} />
          </Link>
          <div className="auth-ref-top-links">
            <Link href="/contact">
              <HelpCircle size={15} /> Help
            </Link>
            <Link href="/">
              <ArrowLeft size={15} /> Library
            </Link>
          </div>
        </div>

        <div className="auth-ref-center">
          <div className="auth-ref-heading">
            <h1>Welcome to {SITE_CONFIG.appName}</h1>
            <p>Sign in to access your reading shelf, messages, and writer&apos;s desk.</p>
          </div>

          {error && (
            <div className="badge-status suspended" style={{ width: '100%', padding: '10px 12px', marginBottom: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="auth-ref-form">
            <div className="form-field">
              <label className="form-field-label" htmlFor="login-email">
                Email Address <span className="req">*</span>
              </label>
              <div className="input-group">
                <Mail size={16} className="muted" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="Enter your email address"
                />
              </div>
            </div>

            <div className="form-field">
              <div className="auth-ref-label-row">
                <label className="form-field-label" htmlFor="login-password">
                  Password <span className="req">*</span>
                </label>
                <Link href="/forgot-password" className="forgot-link">
                  Forgot password?
                </Link>
              </div>
              <div className="input-group">
                <KeyRound size={16} className="muted" />
                <input
                  id="login-password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  maxLength={128}
                  placeholder="Enter your password"
                />
                <button type="button" className="password-toggle-btn" onClick={() => setShowPw(!showPw)} aria-label="Toggle password">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="auth-ref-submit" disabled={busy}>
              <LogIn size={16} /> {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>

        <div className="auth-ref-bottom">
          <span>
            &copy; {new Date().getFullYear()} {SITE_CONFIG.appName}
          </span>
          <div className="auth-ref-bottom-links">
            <Link href="/signup">Create account</Link>
            <span>|</span>
            <Link href="/contact">Support</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

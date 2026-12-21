'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, HelpCircle, KeyRound, Mail, Phone, User, UserPlus } from 'lucide-react';
import { confirmSignUp, signUp } from 'aws-amplify/auth';
import { SITE_CONFIG } from '@/lib/amplify';

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<'register' | 'verify'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signUp({
        username: email.trim(),
        password,
        options: {
          userAttributes: {
            email: email.trim(),
            name: name.trim(),
            ...(phone.trim() ? { phone_number: phone.trim() } : {}),
          },
        },
      });
      setStep('verify');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setBusy(false);
    }
  };

  const onVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await confirmSignUp({ username: email.trim(), confirmationCode: otp.trim() });
      router.push('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-ref-split">
      <aside className="auth-ref-media signup-theme" aria-label="Artwork">
        <div className="auth-ref-media-overlay">
          <div className="auth-ref-media-copy">
            <h2>Join {SITE_CONFIG.appName}</h2>
            <p>Create your account to read, save favorites, message authors, and publish stories.</p>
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
            <h1>{step === 'register' ? 'Create your account' : 'Verify your email'}</h1>
            <p>
              {step === 'register'
                ? 'Start reading immediately. Request author status anytime.'
                : `Enter the 6-digit code sent to ${email}.`}
            </p>
          </div>

          {error && (
            <div className="badge-status suspended" style={{ width: '100%', padding: '10px 12px', marginBottom: 14 }}>
              {error}
            </div>
          )}

          {step === 'register' ? (
            <form onSubmit={onRegister} className="auth-ref-form">
              <div className="form-field">
                <label className="form-field-label" htmlFor="reg-name">
                  Full Name <span className="req">*</span>
                </label>
                <div className="input-group">
                  <User size={16} className="muted" />
                  <input id="reg-name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Enter your full name" />
                </div>
              </div>

              <div className="form-field">
                <label className="form-field-label" htmlFor="reg-email">
                  Email Address <span className="req">*</span>
                </label>
                <div className="input-group">
                  <Mail size={16} className="muted" />
                  <input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Enter your email address" />
                </div>
              </div>

              <div className="form-field">
                <label className="form-field-label" htmlFor="reg-phone">
                  Phone Number <small className="muted">(optional)</small>
                </label>
                <div className="input-group">
                  <Phone size={16} className="muted" />
                  <input id="reg-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+919876543210" />
                </div>
              </div>

              <div className="form-field">
                <label className="form-field-label" htmlFor="reg-pw">
                  Password <span className="req">*</span>
                </label>
                <div className="input-group">
                  <KeyRound size={16} className="muted" />
                  <input
                    id="reg-pw"
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    maxLength={128}
                    placeholder="Create a password"
                  />
                  <button type="button" className="password-toggle-btn" onClick={() => setShowPw(!showPw)} aria-label="Toggle password">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <label style={{ display: 'flex', gap: 8, fontSize: '0.82rem', alignItems: 'flex-start' }}>
                <input type="checkbox" required />
                <span>I confirm I am {SITE_CONFIG.minAge}+ and understand this platform hosts mature stories.</span>
              </label>

              <button type="submit" className="auth-ref-submit" disabled={busy}>
                <UserPlus size={16} /> {busy ? 'Creating...' : 'Complete Registration'}
              </button>
            </form>
          ) : (
            <form onSubmit={onVerify} className="auth-ref-form">
              <div className="form-field">
                <label className="form-field-label" htmlFor="reg-otp">
                  6-Digit Code <span className="req">*</span>
                </label>
                <div className="input-group">
                  <input
                    id="reg-otp"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    maxLength={6}
                    placeholder="123456"
                    style={{ textAlign: 'center', fontWeight: 700, letterSpacing: '0.3em' }}
                  />
                </div>
              </div>
              <button type="submit" className="auth-ref-submit" disabled={busy}>
                {busy ? 'Verifying...' : 'Confirm & Sign In'}
              </button>
            </form>
          )}
        </div>

        <div className="auth-ref-bottom">
          <span>
            &copy; {new Date().getFullYear()} {SITE_CONFIG.appName}
          </span>
          <div className="auth-ref-bottom-links">
            <Link href="/login">Sign in</Link>
            <span>|</span>
            <Link href="/contact">Support</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

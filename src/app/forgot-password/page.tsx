'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, HelpCircle, KeyRound, Mail, Send } from 'lucide-react';
import { confirmResetPassword, resetPassword } from 'aws-amplify/auth';
import { SITE_CONFIG } from '@/lib/amplify';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<'request' | 'confirm'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await resetPassword({ username: email.trim() });
      setStep('confirm');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset code.');
    } finally {
      setBusy(false);
    }
  };

  const onConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await confirmResetPassword({ username: email.trim(), confirmationCode: code.trim(), newPassword });
      router.push('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-ref-split">
      <aside className="auth-ref-media forgot-theme" aria-label="Artwork">
        <div className="auth-ref-media-overlay">
          <div className="auth-ref-media-copy">
            <h2>
              Recover your
              <br />
              account
            </h2>
            <p>We&apos;ll send a secure verification code to your registered email address.</p>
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
            <h1>{step === 'request' ? 'Reset your password' : 'Set new password'}</h1>
            <p>
              {step === 'request'
                ? 'Enter your registered email address to receive a reset code.'
                : `Enter the code sent to ${email} and choose a new password.`}
            </p>
          </div>

          {error && (
            <div className="badge-status suspended" style={{ width: '100%', padding: '10px 12px', marginBottom: 14 }}>
              {error}
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={onRequest} className="auth-ref-form">
              <div className="form-field">
                <label className="form-field-label" htmlFor="forgot-email">
                  Email Address <span className="req">*</span>
                </label>
                <div className="input-group">
                  <Mail size={16} className="muted" />
                  <input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="Enter your email address" />
                </div>
              </div>
              <button type="submit" className="auth-ref-submit" disabled={busy}>
                <Send size={16} /> {busy ? 'Sending...' : 'Send Reset Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={onConfirm} className="auth-ref-form">
              <div className="form-field">
                <label className="form-field-label" htmlFor="reset-code">
                  Verification Code <span className="req">*</span>
                </label>
                <div className="input-group">
                  <input id="reset-code" value={code} onChange={(e) => setCode(e.target.value)} required placeholder="Enter 6-digit code" />
                </div>
              </div>
              <div className="form-field">
                <label className="form-field-label" htmlFor="reset-pw">
                  New Password <span className="req">*</span>
                </label>
                <div className="input-group">
                  <KeyRound size={16} className="muted" />
                  <input id="reset-pw" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} maxLength={128} placeholder="Enter new password" />
                </div>
              </div>
              <button type="submit" className="auth-ref-submit" disabled={busy}>
                {busy ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>

        <div className="auth-ref-bottom">
          <span>
            &copy; {new Date().getFullYear()} {SITE_CONFIG.appName}
          </span>
          <div className="auth-ref-bottom-links">
            <Link href="/login">Back to sign in</Link>
            <span>|</span>
            <Link href="/signup">Create account</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Check, ExternalLink, LogOut, RotateCcw, ShieldCheck, Slash } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/amplify';

const STORAGE_KEY = 'storyhub_age_entry_v3';

export function AgeGate() {
  const [state, setState] = useState<'loading' | 'ok' | 'no' | 'prompt'>('loading');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === '1') setState('ok');
      else if (saved === '0') setState('no');
      else setState('prompt');
    } catch {
      setState('prompt');
    }
  }, []);

  const accept = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {}
    setState('ok');
  };

  const leave = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '0');
    } catch {}
    setState('no');
  };

  const reset = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setState('prompt');
  };

  if (state === 'loading' || state === 'ok') return null;

  if (state === 'no') {
    return (
      <div className="age-gate-blocked" role="dialog" aria-modal="true">
        <div className="age-gate-blocked-card">
          <span className="badge-status suspended" style={{ margin: '0 auto 12px' }}>
            <Slash size={14} /> Access Restricted
          </span>
          <h2>{SITE_CONFIG.minAge}+ Age Requirement Not Met</h2>
          <p className="muted">
            {SITE_CONFIG.appName} content is strictly curated for adult audiences ({SITE_CONFIG.minAge}+).
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
            <a className="btn-primary" href="https://www.google.com/">
              <ExternalLink size={15} /> Leave Website
            </a>
            <button type="button" className="btn-ghost" onClick={reset}>
              <RotateCcw size={15} /> Re-verify
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="age-gate" role="dialog" aria-modal="true" aria-labelledby="age-gate-title">
      <div className="age-gate-card">
        <div className="age-gate-left">
          <span className="age-gate-badge">
            <ShieldCheck size={14} /> {SITE_CONFIG.minAge}+ Adults Only
          </span>
          <h2 id="age-gate-title">Adults only — confirm your age</h2>
          <p className="muted">
            This platform is strictly for adult audiences ({SITE_CONFIG.minAge}+). Stories may contain mature romance and adult themes.
          </p>
          <div className="age-gate-admin">
            <strong>Platform Administration</strong>
            <p>{SITE_CONFIG.adminNotice}</p>
            <a href={SITE_CONFIG.instagramUrl} target="_blank" rel="noopener noreferrer">
              Official Contact · {SITE_CONFIG.instagramHandle}
            </a>
          </div>
          <div className="age-gate-actions">
            <button type="button" className="btn-primary" onClick={accept}>
              <Check size={16} /> I am {SITE_CONFIG.minAge}+ — Enter Site
            </button>
            <button type="button" className="btn-ghost" onClick={leave}>
              <LogOut size={16} /> Under {SITE_CONFIG.minAge} — Exit
            </button>
          </div>
        </div>
        <div className="age-gate-right" aria-hidden="true">
          <img src="/assets/img/mascot.svg" alt="Mascot" />
        </div>
      </div>
    </div>
  );
}

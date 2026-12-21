import Link from 'next/link';
import { Instagram, Mail, ShieldCheck } from 'lucide-react';
import { SITE_CONFIG } from '@/lib/amplify';

export default function AboutPage() {
  return (
    <div style={{ paddingTop: 28, display: 'grid', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 'clamp(1.8rem, 4vw, 2.5rem)' }}>About {SITE_CONFIG.appName}</h1>
        <p className="muted">Community guidelines, administration details, and official contact channels.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: 20 }}>
        <section className="card" style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge-status active">
              <ShieldCheck size={14} /> {SITE_CONFIG.minAge}+ Community
            </span>
            <span className="badge-status invited">New platform admin</span>
          </div>
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Platform Administration</h2>
          <p style={{ margin: 0, lineHeight: 1.65 }}>{SITE_CONFIG.adminNotice}</p>
          <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
            Managed by a <strong>{SITE_CONFIG.adminAge}-year-old</strong> administrator &mdash; not the previous admin.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a className="btn-primary" href={SITE_CONFIG.instagramUrl} target="_blank" rel="noopener noreferrer">
              <Instagram size={16} /> Follow {SITE_CONFIG.instagramHandle}
            </a>
            <Link className="btn-ghost" href="/contact">
              <Mail size={16} /> Contact Support
            </Link>
          </div>
        </section>

        <section className="card" style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Platform Guidelines</h2>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8, lineHeight: 1.55 }} className="muted">
            <li>Strictly for adult audiences ({SITE_CONFIG.minAge}+).</li>
            <li>Verified members can like, save, comment, and publish stories.</li>
            <li>Official announcements are posted only on the Instagram account linked above.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}

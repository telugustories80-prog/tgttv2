'use client';

import { useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import { getDataClient } from '@/lib/amplify';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const client = getDataClient();
      if (client) {
        await client.models.ContactMessage.create({ name: name.trim(), email: email.trim(), message: message.trim() });
      }
      setSent(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ maxWidth: 620, margin: '32px auto 0' }}>
      <section className="card" style={{ display: 'grid', gap: 16 }}>
        <div>
          <h1 style={{ margin: '0 0 6px' }}>Contact Support</h1>
          <p className="muted" style={{ margin: 0 }}>Send a message to the platform admin.</p>
        </div>

        {sent && (
          <div className="badge-status active" style={{ padding: '10px 14px' }}>
            <CheckCircle2 size={16} /> Thanks! Your message has been received.
          </div>
        )}
        {error && (
          <div className="badge-status suspended" style={{ padding: '10px 14px' }}>
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} style={{ display: 'grid', gap: 14 }}>
          <div className="form-field">
            <label className="form-field-label" htmlFor="c-name">Your Name</label>
            <div className="input-group">
              <input id="c-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} placeholder="Your name" />
            </div>
          </div>
          <div className="form-field">
            <label className="form-field-label" htmlFor="c-email">Email Address</label>
            <div className="input-group">
              <input id="c-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={190} placeholder="you@example.com" />
            </div>
          </div>
          <div className="form-field">
            <label className="form-field-label" htmlFor="c-msg">Message</label>
            <textarea
              id="c-msg"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
              maxLength={1200}
              rows={5}
              placeholder="How can we help?"
              style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border)', fontFamily: 'inherit', fontSize: '0.9rem' }}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={busy}>
            <Send size={15} /> {busy ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </section>
    </div>
  );
}

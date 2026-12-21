import Link from 'next/link';
import { BookOpen, Eye } from 'lucide-react';
import { DEMO_STORIES } from '@/lib/amplify';

export default function AuthorsPage() {
  const authorMap = new Map<string, { name: string; count: number; views: number }>();
  for (const s of DEMO_STORIES) {
    const cur = authorMap.get(s.authorName) ?? { name: s.authorName, count: 0, views: 0 };
    cur.count += 1;
    cur.views += s.views;
    authorMap.set(s.authorName, cur);
  }
  const authors = Array.from(authorMap.values());

  return (
    <div style={{ paddingTop: 28, display: 'grid', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0 }}>Authors</h1>
        <p className="muted">Published writers on the platform.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: 16 }}>
        {authors.map((a) => (
          <Link key={a.name} href={`/?q=${encodeURIComponent(a.name)}`} className="card" style={{ textDecoration: 'none', display: 'grid', gap: 8 }}>
            <strong style={{ fontSize: '1.05rem' }}>{a.name}</strong>
            <div className="muted" style={{ display: 'flex', gap: 14, fontSize: '0.84rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <BookOpen size={14} /> {a.count} stories
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Eye size={14} /> {a.views} views
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Eye } from 'lucide-react';
import { DEMO_STORIES, fetchAllStories, type StoryItem } from '@/lib/amplify';

export default function AuthorsPage() {
  const [stories, setStories] = useState<StoryItem[]>(DEMO_STORIES);

  useEffect(() => {
    fetchAllStories(true)
      .then((all) => {
        if (all?.length) setStories(all);
      })
      .catch(() => {});
  }, []);

  const authors = useMemo(() => {
    const authorMap = new Map<string, { name: string; count: number; views: number }>();
    for (const s of stories) {
      const cur = authorMap.get(s.authorName) ?? { name: s.authorName, count: 0, views: 0 };
      cur.count += 1;
      cur.views += s.views;
      authorMap.set(s.authorName, cur);
    }
    return Array.from(authorMap.values()).sort((a, b) => b.count - a.count);
  }, [stories]);

  return (
    <div style={{ paddingTop: 28, display: 'grid', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0 }}>Authors</h1>
        <p className="muted">{authors.length} published writers on the platform.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: 16 }}>
        {authors.map((a) => (
          <Link key={a.name} href={`/?q=${encodeURIComponent(a.name)}`} className="card" style={{ textDecoration: 'none', display: 'grid', gap: 8 }}>
            <strong style={{ fontSize: '1.05rem' }}>{a.name}</strong>
            <div className="muted" style={{ display: 'flex', gap: 14, fontSize: '0.84rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <BookOpen size={14} /> {a.count} {a.count === 1 ? 'story' : 'stories'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Eye size={14} /> {a.views.toLocaleString()} views
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

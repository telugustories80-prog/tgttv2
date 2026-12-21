'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { DEMO_STORIES, fetchAllStories, type StoryItem } from '@/lib/amplify';

export default function CategoriesPage() {
  const [stories, setStories] = useState<StoryItem[]>(DEMO_STORIES);

  useEffect(() => {
    fetchAllStories(true)
      .then((all) => {
        if (all?.length) setStories(all);
      })
      .catch(() => {});
  }, []);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of stories) {
      map.set(s.category, (map.get(s.category) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [stories]);

  return (
    <div style={{ paddingTop: 28, display: 'grid', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0 }}>Categories</h1>
        <p className="muted">Browse {stories.length} published stories across {categories.length} genres.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(220px, 100%), 1fr))', gap: 16 }}>
        {categories.map(([cat, count]) => (
          <Link key={cat} href={`/?q=${encodeURIComponent(cat)}`} className="card" style={{ textDecoration: 'none', display: 'grid', gap: 6 }}>
            <span className="tag" style={{ width: 'fit-content' }}>{cat}</span>
            <strong style={{ fontSize: '1.6rem' }}>{count}</strong>
            <span className="muted" style={{ fontSize: '0.84rem' }}>Published stories</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

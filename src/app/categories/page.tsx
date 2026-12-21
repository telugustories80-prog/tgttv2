'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { DEMO_STORIES, getDataClient, type StoryItem } from '@/lib/amplify';

export default function CategoriesPage() {
  const [stories, setStories] = useState<StoryItem[]>(DEMO_STORIES);

  useEffect(() => {
    const client = getDataClient();
    if (!client) return;
    client.models.Story.list({
      filter: { status: { eq: 'published' } },
      limit: 1000,
    })
      .then(({ data }) => {
        if (data?.length) {
          setStories(
            data.map((s) => ({
              id: s.id,
              title: s.title,
              slug: s.slug,
              excerpt: s.excerpt,
              body: s.body,
              category: s.category,
              coverImage: s.coverImage,
              readTimeMinutes: s.readTimeMinutes ?? 5,
              status: s.status === 'draft' ? 'draft' : 'published',
              views: s.views ?? 0,
              likesCount: s.likesCount ?? 0,
              commentsCount: s.commentsCount ?? 0,
              authorId: s.authorId,
              authorName: s.authorName,
              createdAt: s.publishedAt ?? s.createdAt ?? '',
            }))
          );
        }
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

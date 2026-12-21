'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Eye } from 'lucide-react';
import { DEMO_STORIES, getDataClient, type StoryItem } from '@/lib/amplify';

export default function AuthorsPage() {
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

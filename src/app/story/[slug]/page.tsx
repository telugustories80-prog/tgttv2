'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, Bookmark, Check, Heart, Share2 } from 'lucide-react';
import { DEMO_STORIES, getDataClient, storyCoverUrl, type StoryItem } from '@/lib/amplify';

export default function StoryReaderPage() {
  const params = useParams<{ slug: string }>();
  const slug = decodeURIComponent(params.slug ?? '');
  const [story, setStory] = useState<StoryItem | null>(
    () => DEMO_STORIES.find((s) => s.slug === slug) ?? null
  );
  const [related, setRelated] = useState<StoryItem[]>([]);
  const [fontSize, setFontSize] = useState(18);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const saved = parseInt(localStorage.getItem('storyhub_reader_font_px') || '18', 10);
      if (saved >= 15 && saved <= 24) setFontSize(saved);
    } catch {}

    const client = getDataClient();
    if (!client) {
      const found = DEMO_STORIES.find((s) => s.slug === slug) ?? DEMO_STORIES[0];
      setStory(found);
      setRelated(DEMO_STORIES.filter((s) => s.slug !== found.slug));
      return;
    }

    client.models.Story.listStoryBySlug({ slug }).then(({ data }) => {
      if (data && data.length > 0) {
        const s = data[0];
        const mapped: StoryItem = {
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
          createdAt: s.publishedAt ?? s.createdAt ?? new Date().toISOString(),
        };
        setStory(mapped);
      }
    }).catch(() => {});
  }, [slug]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = Math.max(1, doc.scrollHeight - window.innerHeight);
      setProgress(Math.min(100, Math.round((window.scrollY / total) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const updateFont = (delta: number) => {
    const next = Math.max(15, Math.min(24, fontSize + delta));
    setFontSize(next);
    try {
      localStorage.setItem('storyhub_reader_font_px', String(next));
    } catch {}
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  if (!story) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: '40px auto', textAlign: 'center' }}>
        <h1>Story Not Found</h1>
        <p className="muted">This story may have been moved or unpublished.</p>
        <Link className="btn-primary" href="/">
          <ArrowLeft size={16} /> Back to Library
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="reading-progress-track" aria-hidden="true">
        <div className="reading-progress-bar" style={{ width: `${progress}%` }} />
      </div>

      <article className="reader-view">
        <header>
          <img className="story-cover" src={storyCoverUrl(story.coverImage, 0)} alt={story.title} />
          <div className="reader-toolbar">
            <span className="tag">{story.category}</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="btn-ghost small" onClick={() => updateFont(-1)} aria-label="Decrease font size">
                A-
              </button>
              <button type="button" className="btn-ghost small" onClick={() => updateFont(1)} aria-label="Increase font size">
                A+
              </button>
              <button type="button" className="btn-ghost small" onClick={copyLink}>
                {copied ? <Check size={14} /> : <Share2 size={14} />} {copied ? 'Copied' : 'Share'}
              </button>
            </div>
          </div>
          <h1>{story.title}</h1>
          <p className="muted" style={{ fontSize: '0.88rem' }}>
            By <strong>{story.authorName}</strong> · {story.views} views · {story.readTimeMinutes} min read
          </p>
          <p>{story.excerpt}</p>
        </header>

        <div className="story-body" style={{ fontSize: `${fontSize}px` }}>
          {story.body.split(/\n+/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        <div className="story-actions">
          <Link className="btn-primary" href="/login">
            <Heart size={15} /> Like · {story.likesCount}
          </Link>
          <Link className="btn-ghost" href="/login">
            <Bookmark size={15} /> Save
          </Link>
          <Link className="btn-ghost" href="/">
            <ArrowLeft size={15} /> Back to library
          </Link>
        </div>
      </article>

      {related.length > 0 && (
        <section className="related-stories-section">
          <h2 style={{ fontSize: '1.15rem', marginBottom: 12 }}>More stories</h2>
          <div className="related-stories-grid">
            {related.map((rel, idx) => (
              <Link key={rel.id} className="related-story-card" href={`/story/${encodeURIComponent(rel.slug)}`}>
                <img
                  src={storyCoverUrl(rel.coverImage, idx + 1)}
                  alt={rel.title}
                  style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8 }}
                />
                <span className="muted" style={{ fontSize: '0.75rem' }}>
                  {rel.readTimeMinutes} min read · By {rel.authorName}
                </span>
                <strong>{rel.title}</strong>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

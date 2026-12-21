'use client';

import Link from 'next/link';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUpDown, Clock, Eye, Heart, MessageCircle, Pause, Play, Sparkles, User, Zap } from 'lucide-react';
import { DEMO_STORIES, getDataClient, storyCoverUrl, type StoryItem } from '@/lib/amplify';

const HERO_ADS = Array.from({ length: 17 }, (_, i) => ({
  img: `/assets/img/hero${i + 1}.png`,
  title: `StoryHub Featured ${i + 1}`,
}));

function HomeContent() {
  const searchParams = useSearchParams();
  const q = (searchParams.get('q') ?? '').trim().toLowerCase();
  const [stories, setStories] = useState<StoryItem[]>(DEMO_STORIES);
  const [sort, setSort] = useState<'newest' | 'views' | 'likes'>('newest');
  const [category, setCategory] = useState<string>('');
  const [slide, setSlide] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const client = getDataClient();
    if (!client) return;
    client.models.Story.list({
      filter: { status: { eq: 'published' } },
      limit: 1000,
    })
      .then(({ data }) => {
        if (data && data.length > 0) {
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
              createdAt: s.publishedAt ?? s.createdAt ?? new Date().toISOString(),
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setSlide((s) => (s + 1) % HERO_ADS.length), 5000);
    return () => window.clearInterval(id);
  }, [playing]);

  const categories = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of stories) {
      map.set(s.category, (map.get(s.category) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [stories]);

  const filtered = useMemo(() => {
    let list = stories.filter((s) => {
      if (category && s.category !== category) return false;
      if (q) {
        const hay = `${s.title} ${s.excerpt} ${s.category} ${s.authorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === 'views') return b.views - a.views;
      if (sort === 'likes') return b.likesCount - a.likesCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return list;
  }, [stories, category, q, sort]);

  return (
    <>
      <section className="hero-ref-wrap" aria-label="Featured showcase">
        {HERO_ADS.map((ad, idx) => (
          <div key={ad.img} className={`hero-slide${idx === slide ? ' is-active' : ''}`}>
            <img src={ad.img} alt={ad.title} className="hero-slide-image" />
          </div>
        ))}
        <div className="hero-ref-controls">
          <button type="button" className="player-ctrl-btn" onClick={() => setPlaying(!playing)} aria-label="Play or pause">
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <div className="hero-carousel-dots" role="tablist">
            {HERO_ADS.map((ad, idx) => (
              <button
                key={ad.img}
                type="button"
                className={`dot${idx === slide ? ' is-active' : ''}`}
                onClick={() => setSlide(idx)}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>
          <span className="player-slide-count">
            {slide + 1} / {HERO_ADS.length}
          </span>
        </div>
      </section>

      <div id="library" style={{ marginTop: 24 }} />

      <div className="sort-pills-row" style={{ marginBottom: 16 }}>
        <span className="sort-pills-label">
          <ArrowUpDown size={14} /> Sort:
        </span>
        <button type="button" className={`pill-btn${sort === 'newest' ? ' is-active' : ''}`} onClick={() => setSort('newest')}>
          <Sparkles size={14} /> Newest
        </button>
        <button type="button" className={`pill-btn${sort === 'views' ? ' is-active' : ''}`} onClick={() => setSort('views')}>
          <Eye size={14} /> Most Viewed
        </button>
        <button type="button" className={`pill-btn${sort === 'likes' ? ' is-active' : ''}`} onClick={() => setSort('likes')}>
          <Heart size={14} /> Most Liked
        </button>
      </div>

      {categories.length > 0 && (
        <>
          <section className="genres-heading">
            <div className="genres-heading-inner">
              <span className="genres-accent-bar" aria-hidden="true" />
              <div>
                <h2>Genres</h2>
                <p>Jump into a category or clear filters to see everything.</p>
              </div>
            </div>
            {category && (
              <button type="button" className="btn-ghost small" onClick={() => setCategory('')}>
                Clear filter
              </button>
            )}
          </section>

          <div className="genre-pills-row" style={{ marginBottom: 22 }}>
            {categories.map(([cat, count]) => (
              <button
                key={cat}
                type="button"
                className={`genre-pill${category === cat ? ' is-active' : ''}`}
                onClick={() => setCategory(category === cat ? '' : cat)}
              >
                <span>{cat}</span>
                <span className="genre-pill-count">{count}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <section className="story-overlay-grid" id="stories">
        {filtered.map((story, idx) => {
          const catClass = `cat-${story.category.toLowerCase()}`;
          return (
            <article key={story.id} className="story-card story-overlay-card">
              <div className="story-overlay-media">
                <img src={storyCoverUrl(story.coverImage, idx)} alt={story.title} loading="lazy" />
                <div className="story-overlay-scrim" aria-hidden="true" />
              </div>

              <div className="story-overlay-top">
                {idx < 4 ? (
                  <span className="story-overlay-pill">
                    <Zap size={12} /> Featured
                  </span>
                ) : (
                  <span />
                )}
                <span className="story-overlay-pill">
                  <Heart size={12} /> {story.likesCount}
                </span>
              </div>

              <div className="story-overlay-body">
                <div className="story-overlay-time">
                  <Clock size={13} /> {story.readTimeMinutes} min read
                </div>
                <span className={`story-overlay-tag ${catClass}`}>{story.category}</span>
                <h2>
                  <Link className="story-overlay-title-link" href={`/story/${encodeURIComponent(story.slug)}`}>
                    {story.title}
                  </Link>
                </h2>
                <p>{story.excerpt}</p>
                <div className="story-overlay-meta">
                  <span className="story-overlay-author">
                    <User size={13} /> {story.authorName}
                  </span>
                  <div className="story-overlay-stats">
                    <span>
                      <Heart size={13} /> {story.likesCount}
                    </span>
                    <span>
                      <MessageCircle size={13} /> {story.commentsCount}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}

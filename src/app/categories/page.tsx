import Link from 'next/link';
import { DEMO_STORIES } from '@/lib/amplify';

export default function CategoriesPage() {
  const map = new Map<string, number>();
  for (const s of DEMO_STORIES) {
    map.set(s.category, (map.get(s.category) ?? 0) + 1);
  }
  const categories = Array.from(map.entries());

  return (
    <div style={{ paddingTop: 28, display: 'grid', gap: 20 }}>
      <div>
        <h1 style={{ margin: 0 }}>Categories</h1>
        <p className="muted">Browse published stories by genre.</p>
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

/**
 * One-time MySQL (phpMyAdmin JSON export) -> AWS Amplify Data migration script.
 *
 * Usage:
 *   1. Export `stories.json` (and optionally `comments.json`) from phpMyAdmin into ./migration-data/
 *   2. Ensure `amplify_outputs.json` exists (`npx ampx sandbox` or downloaded from Amplify Console)
 *   3. Run: npm run migrate
 */
import fs from 'node:fs';
import path from 'node:path';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';

const outputsPath = path.resolve('amplify_outputs.json');
if (!fs.existsSync(outputsPath)) {
  console.error('Missing amplify_outputs.json. Run `npx ampx sandbox` or download it from Amplify Console first.');
  process.exit(1);
}

const outputs = JSON.parse(fs.readFileSync(outputsPath, 'utf8'));
Amplify.configure(outputs);
const client = generateClient();

function extractRows(json) {
  if (Array.isArray(json)) {
    const tableEntry = json.find((item) => item && item.type === 'table' && Array.isArray(item.data));
    return tableEntry ? tableEntry.data : json;
  }
  return [];
}

const storiesFile = path.resolve('migration-data/stories.json');
if (!fs.existsSync(storiesFile)) {
  console.error('Place your phpMyAdmin export at ./migration-data/stories.json');
  process.exit(1);
}

const rows = extractRows(JSON.parse(fs.readFileSync(storiesFile, 'utf8')));
console.log(`Found ${rows.length} stories to migrate...`);

let migrated = 0;
for (const r of rows) {
  try {
    await client.models.Story.create({
      title: String(r.title || 'Untitled'),
      slug: String(r.slug || `story-${r.id}`),
      excerpt: String(r.excerpt || ''),
      body: String(r.body || ''),
      category: String(r.category || 'General'),
      coverImage: r.cover_image ? String(r.cover_image) : null,
      readTimeMinutes: Number(r.read_time_minutes || 5),
      plannedChapters: Number(r.planned_chapters || 1),
      status: r.status === 'published' ? 'published' : 'draft',
      views: Number(r.views || 0),
      likesCount: Number(r.likes_count || 0),
      commentsCount: Number(r.comments_count || 0),
      authorId: String(r.author_id || 'migrated'),
      authorName: String(r.author_name || 'Author'),
      publishedAt: r.created_at ? new Date(String(r.created_at).replace(' ', 'T') + 'Z').toISOString() : new Date().toISOString(),
    });
    migrated++;
  } catch (err) {
    console.error(`Failed story #${r.id} (${r.slug}):`, err?.message || err);
  }
}

console.log(`Done! Migrated ${migrated}/${rows.length} stories.`);

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const TABLE = 'Story-do4pej44efdz5dbqn4jfu3wy2i-NONE';
const REGION = 'ap-south-1';
const PROFILE = 'tgttv2';

const storiesPath = path.resolve('migration-data/stories.json');
const stories = JSON.parse(fs.readFileSync(storiesPath, 'utf8'));

function toAsciiJson(obj) {
  return JSON.stringify(obj).replace(/[^\x00-\x7F]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

function toAttr(val) {
  if (val === null || val === undefined) return { NULL: true };
  if (typeof val === 'number') return { N: String(val) };
  if (typeof val === 'boolean') return { BOOL: val };
  return { S: String(val) };
}

function buildItem(s) {
  const id = `story-${s.legacyId ?? crypto.randomUUID()}`;
  const now = s.publishedAt || new Date().toISOString();
  return {
    id: toAttr(id),
    __typename: toAttr('Story'),
    title: toAttr(s.title || 'Untitled'),
    slug: toAttr(s.slug || id),
    excerpt: toAttr(s.excerpt || ''),
    body: toAttr(s.body || ''),
    category: toAttr(s.category || 'General'),
    ...(s.coverImage ? { coverImage: toAttr(s.coverImage) } : {}),
    readTimeMinutes: toAttr(Number(s.readTimeMinutes || 5)),
    plannedChapters: toAttr(Number(s.plannedChapters || 1)),
    status: toAttr(s.status === 'draft' ? 'draft' : 'published'),
    views: toAttr(Number(s.views || 0)),
    likesCount: toAttr(0),
    commentsCount: toAttr(0),
    authorId: toAttr(String(s.authorId || '1')),
    authorName: toAttr(String(s.authorName || 'Author')),
    publishedAt: toAttr(now),
    createdAt: toAttr(now),
    updatedAt: toAttr(now),
    owner: toAttr(String(s.authorId || '1')),
  };
}

let written = 0;
let skipped = 0;

for (let i = 0; i < stories.length; i += 25) {
  const chunk = stories.slice(i, i + 25);
  const payload = {
    [TABLE]: chunk.map((s) => ({
      PutRequest: { Item: buildItem(s) },
    })),
  };

  const tmpFile = path.resolve('migration-data/.batch.json');
  fs.writeFileSync(tmpFile, toAsciiJson(payload), 'ascii');
  try {
    execFileSync(
      'aws',
      ['dynamodb', 'batch-write-item', '--request-items', `file://${tmpFile}`, '--region', REGION, '--profile', PROFILE],
      { stdio: 'pipe' }
    );
    written += chunk.length;
  } catch {
    for (const s of chunk) {
      const singleFile = path.resolve('migration-data/.single.json');
      fs.writeFileSync(singleFile, toAsciiJson(buildItem(s)), 'ascii');
      try {
        execFileSync(
          'aws',
          ['dynamodb', 'put-item', '--table-name', TABLE, '--item', `file://${singleFile}`, '--region', REGION, '--profile', PROFILE],
          { stdio: 'pipe' }
        );
        written++;
      } catch (err) {
        skipped++;
        console.error(`Skipped story ${s.legacyId} (${s.slug}): ${err.message}`);
      }
    }
  }
}

console.log(JSON.stringify({ total: stories.length, written, skipped }, null, 2));

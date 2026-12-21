import fs from 'node:fs';
import path from 'node:path';

/**
 * Parses MySQL `INSERT INTO `table` (...) VALUES (...), (...);` statements
 * from phpMyAdmin SQL dumps without needing a running MySQL server.
 */
function parseSqlInserts(sqlText) {
  const rows = [];
  const insertRegex = /INSERT INTO `[^`]+` \(([^)]+)\) VALUES\s*/g;
  let match;

  while ((match = insertRegex.exec(sqlText)) !== null) {
    const columns = match[1]
      .split(',')
      .map((c) => c.trim().replace(/^`|`$/g, ''));

    let i = insertRegex.lastIndex;
    const len = sqlText.length;

    while (i < len) {
      while (i < len && /[\s,]/.test(sqlText[i])) i++;
      if (i >= len || sqlText[i] === ';') {
        i++;
        break;
      }
      if (sqlText[i] !== '(') break;
      i++; // skip '('

      const values = [];
      while (i < len) {
        while (i < len && /\s/.test(sqlText[i])) i++;
        if (sqlText[i] === "'") {
          i++; // skip opening quote
          let str = '';
          while (i < len) {
            const ch = sqlText[i];
            if (ch === '\\') {
              const next = sqlText[i + 1];
              if (next === 'n') str += '\n';
              else if (next === 'r') str += '\r';
              else if (next === 't') str += '\t';
              else if (next === '0') str += '\0';
              else str += next ?? '';
              i += 2;
              continue;
            }
            if (ch === "'" && sqlText[i + 1] === "'") {
              str += "'";
              i += 2;
              continue;
            }
            if (ch === "'") {
              i++; // closing quote
              break;
            }
            str += ch;
            i++;
          }
          values.push(str);
        } else {
          let token = '';
          while (i < len && sqlText[i] !== ',' && sqlText[i] !== ')') {
            token += sqlText[i++];
          }
          const trimmed = token.trim();
          if (trimmed.toUpperCase() === 'NULL') values.push(null);
          else if (/^-?\d+(\.\d+)?$/.test(trimmed)) values.push(Number(trimmed));
          else values.push(trimmed);
        }

        while (i < len && /\s/.test(sqlText[i])) i++;
        if (sqlText[i] === ',') {
          i++;
          continue;
        }
        if (sqlText[i] === ')') {
          i++;
          break;
        }
      }

      const obj = {};
      columns.forEach((col, idx) => {
        obj[col] = values[idx] ?? null;
      });
      rows.push(obj);
    }
  }

  return rows;
}

const dataDir = path.resolve(process.cwd(), 'migration-data');
const readTable = (suffix) => {
  const file = fs.readdirSync(dataDir).find((f) => f.endsWith(suffix));
  if (!file) return [];
  return parseSqlInserts(fs.readFileSync(path.join(dataDir, file), 'utf8'));
};

const users = readTable('_table_users.sql');
const stories = readTable('_table_stories.sql');
const comments = readTable('_table_comments.sql');
const contactMessages = readTable('_table_contact_messages.sql');
const chatConversations = readTable('_table_chat_conversations.sql');
const chatMessages = readTable('_table_chat_messages.sql');

const userNameById = new Map(users.map((u) => [String(u.id), u.name]));

const normalizedStories = stories.map((s) => ({
  legacyId: s.id,
  title: s.title,
  slug: s.slug,
  excerpt: s.excerpt,
  body: s.body,
  category: s.category || 'General',
  coverImage: s.cover_image || null,
  readTimeMinutes: Number(s.read_time_minutes || 5),
  plannedChapters: Number(s.planned_chapters || 1),
  status: s.status === 'draft' ? 'draft' : 'published',
  views: Number(s.views || 0),
  authorId: String(s.author_id || '1'),
  authorName: userNameById.get(String(s.author_id)) || 'Author',
  publishedAt: s.created_at ? new Date(String(s.created_at).replace(' ', 'T') + 'Z').toISOString() : new Date().toISOString(),
}));

fs.writeFileSync(path.join(dataDir, 'stories.json'), JSON.stringify(normalizedStories, null, 2));

console.log(JSON.stringify({
  users: users.length,
  stories: normalizedStories.length,
  publishedStories: normalizedStories.filter((s) => s.status === 'published').length,
  comments: comments.length,
  contactMessages: contactMessages.length,
  chatConversations: chatConversations.length,
  chatMessages: chatMessages.length,
  output: 'migration-data/stories.json',
}, null, 2));

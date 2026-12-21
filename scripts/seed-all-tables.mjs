import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const REGION = 'ap-south-1';
const PROFILE = 'tgttv2';

const TABLES = {
  UserProfile: 'UserProfile-do4pej44efdz5dbqn4jfu3wy2i-NONE',
  Comment: 'Comment-do4pej44efdz5dbqn4jfu3wy2i-NONE',
  ContactMessage: 'ContactMessage-do4pej44efdz5dbqn4jfu3wy2i-NONE',
  ChatThread: 'ChatThread-do4pej44efdz5dbqn4jfu3wy2i-NONE',
  ChatMessage: 'ChatMessage-do4pej44efdz5dbqn4jfu3wy2i-NONE',
};

function parseSqlInserts(sqlText) {
  const rows = [];
  const insertRegex = /INSERT INTO `[^`]+` \(([^)]+)\) VALUES\s*/g;
  let match;

  while ((match = insertRegex.exec(sqlText)) !== null) {
    const columns = match[1].split(',').map((c) => c.trim().replace(/^`|`$/g, ''));
    let i = insertRegex.lastIndex;
    const len = sqlText.length;

    while (i < len) {
      while (i < len && /[\s,]/.test(sqlText[i])) i++;
      if (i >= len || sqlText[i] === ';') {
        i++;
        break;
      }
      if (sqlText[i] !== '(') break;
      i++;

      const values = [];
      while (i < len) {
        while (i < len && /\s/.test(sqlText[i])) i++;
        if (sqlText[i] === "'") {
          i++;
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
              i++;
              break;
            }
            str += ch;
            i++;
          }
          values.push(str);
        } else {
          let token = '';
          while (i < len && sqlText[i] !== ',' && sqlText[i] !== ')') token += sqlText[i++];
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

function toAsciiJson(obj) {
  return JSON.stringify(obj).replace(/[^\x00-\x7F]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

function toAttr(val) {
  if (val === null || val === undefined) return { NULL: true };
  if (typeof val === 'number') return { N: String(val) };
  if (typeof val === 'boolean') return { BOOL: val };
  return { S: String(val) };
}

function toListAttr(arr) {
  return { L: arr.map((v) => toAttr(v)) };
}

function iso(ts) {
  if (!ts) return new Date().toISOString();
  const s = String(ts).replace(' ', 'T') + 'Z';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function batchWrite(table, items) {
  let written = 0;
  for (let i = 0; i < items.length; i += 25) {
    const chunk = items.slice(i, i + 25);
    const tmpFile = path.resolve('migration-data/.batch-all.json');
    fs.writeFileSync(tmpFile, toAsciiJson({ [table]: chunk.map((Item) => ({ PutRequest: { Item } })) }), 'ascii');
    execFileSync('aws', ['dynamodb', 'batch-write-item', '--request-items', `file://${tmpFile}`, '--region', REGION, '--profile', PROFILE], {
      stdio: 'pipe',
    });
    written += chunk.length;
  }
  return written;
}

const dataDir = path.resolve('migration-data');
const readSql = (suffix) => {
  const f = fs.readdirSync(dataDir).find((name) => name.endsWith(suffix));
  return f ? parseSqlInserts(fs.readFileSync(path.join(dataDir, f), 'utf8')) : [];
};

const users = readSql('_table_users.sql');
const stories = JSON.parse(fs.readFileSync(path.join(dataDir, 'stories.json'), 'utf8'));
const comments = readSql('_table_comments.sql');
const contacts = readSql('_table_contact_messages.sql');
const convs = readSql('_table_chat_conversations.sql');
const participants = readSql('_table_chat_participants.sql');
const chatMsgs = readSql('_table_chat_messages.sql');

const userMap = new Map(users.map((u) => [String(u.id), u]));
const storyMap = new Map(stories.map((s) => [String(s.legacyId), s]));

const userItems = users.map((u) => {
  const created = iso(u.created_at);
  return {
    id: toAttr(`user-${u.id}`),
    __typename: toAttr('UserProfile'),
    email: toAttr(u.email),
    name: toAttr(u.name),
    ...(u.phone ? { phone: toAttr(u.phone) } : {}),
    role: toAttr(u.role === 'admin' || u.role === 'author' ? u.role : 'reader'),
    ...(u.author_requested_at ? { authorRequestedAt: toAttr(iso(u.author_requested_at)) } : {}),
    createdAt: toAttr(created),
    updatedAt: toAttr(iso(u.updated_at)),
    owner: toAttr(`user-${u.id}`),
  };
});

const commentItems = comments.map((c) => {
  const u = userMap.get(String(c.user_id));
  const st = storyMap.get(String(c.story_id));
  const created = iso(c.created_at);
  return {
    id: toAttr(`comment-${c.id}`),
    __typename: toAttr('Comment'),
    storyId: toAttr(`story-${c.story_id}`),
    storyTitle: toAttr(st?.title || `Story #${c.story_id}`),
    storySlug: toAttr(st?.slug || ''),
    userId: toAttr(`user-${c.user_id}`),
    authorName: toAttr(u?.name || 'Reader'),
    body: toAttr(c.body || ''),
    status: toAttr(c.status === 'hidden' ? 'hidden' : 'visible'),
    createdAt: toAttr(created),
    updatedAt: toAttr(created),
    owner: toAttr(`user-${c.user_id}`),
  };
});

const contactItems = contacts.map((m) => {
  const created = iso(m.created_at);
  return {
    id: toAttr(`contact-${m.id}`),
    __typename: toAttr('ContactMessage'),
    name: toAttr(m.name),
    email: toAttr(m.email),
    message: toAttr(m.message),
    isRead: toAttr(Boolean(m.is_read)),
    ...(m.admin_reply ? { adminReply: toAttr(m.admin_reply) } : {}),
    createdAt: toAttr(created),
    updatedAt: toAttr(created),
  };
});

const partByConv = new Map();
for (const p of participants) {
  const cid = String(p.conversation_id);
  if (!partByConv.has(cid)) partByConv.set(cid, []);
  partByConv.get(cid).push(String(p.user_id));
}

const msgByConv = new Map();
for (const m of chatMsgs) {
  const cid = String(m.conversation_id);
  if (!msgByConv.has(cid)) msgByConv.set(cid, []);
  msgByConv.get(cid).push(m);
}

const threadItems = convs.map((cv) => {
  const pIds = (partByConv.get(String(cv.id)) || ['1']).map((uid) => `user-${uid}`);
  const rawIds = partByConv.get(String(cv.id)) || ['1'];
  const nameA = userMap.get(rawIds[0])?.name || 'Member';
  const nameB = userMap.get(rawIds[1])?.name || 'Admin';
  const msgs = msgByConv.get(String(cv.id)) || [];
  const last = msgs[msgs.length - 1];
  const created = iso(cv.created_at);
  return {
    id: toAttr(`thread-${cv.id}`),
    __typename: toAttr('ChatThread'),
    participantIds: toListAttr(pIds),
    participantAName: toAttr(nameA),
    participantBName: toAttr(nameB),
    topic: toAttr(`Conversation #${cv.id}`),
    lastMessage: toAttr(last?.body || ''),
    lastMessageAt: toAttr(last ? iso(last.created_at) : created),
    unreadCount: toAttr(0),
    createdAt: toAttr(created),
    updatedAt: toAttr(iso(cv.updated_at)),
  };
});

const chatMsgItems = chatMsgs.map((m) => {
  const u = userMap.get(String(m.sender_id));
  const pIds = (partByConv.get(String(m.conversation_id)) || [String(m.sender_id)]).map((uid) => `user-${uid}`);
  const created = iso(m.created_at);
  const role = u?.role === 'admin' || u?.role === 'author' ? u.role : 'reader';
  return {
    id: toAttr(`chatmsg-${m.id}`),
    __typename: toAttr('ChatMessage'),
    threadId: toAttr(`thread-${m.conversation_id}`),
    participantIds: toListAttr(pIds),
    senderId: toAttr(`user-${m.sender_id}`),
    senderName: toAttr(u?.name || 'Member'),
    senderRole: toAttr(role),
    body: toAttr(m.body || ''),
    createdAt: toAttr(created),
    updatedAt: toAttr(created),
  };
});

const result = {
  UserProfile: batchWrite(TABLES.UserProfile, userItems),
  Comment: batchWrite(TABLES.Comment, commentItems),
  ContactMessage: batchWrite(TABLES.ContactMessage, contactItems),
  ChatThread: batchWrite(TABLES.ChatThread, threadItems),
  ChatMessage: batchWrite(TABLES.ChatMessage, chatMsgItems),
};

console.log(JSON.stringify(result, null, 2));

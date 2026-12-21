'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Plus, Search, Send, Shield } from 'lucide-react';
import { getDataClient } from '@/lib/amplify';
import type { UserRole } from '@/lib/rbac';

interface ThreadItem {
  id: string;
  participantIds: string[];
  participantAName: string;
  participantBName: string;
  topic: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

interface MessageItem {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  createdAt: string;
}

const DEMO_THREADS: ThreadItem[] = [
  {
    id: 't-1',
    participantIds: ['demo-reader', 'demo-admin'],
    participantAName: 'Kiran Reader',
    participantBName: 'Rohan (Admin)',
    topic: 'Author Access & Story Review',
    lastMessage: 'Sure, I have enabled your author workspace!',
    lastMessageAt: '2026-12-21T08:15:00Z',
    unreadCount: 1,
  },
  {
    id: 't-2',
    participantIds: ['demo-author', 'demo-admin'],
    participantAName: 'Demo Author',
    participantBName: 'Rohan (Admin)',
    topic: 'Cover Image Upload Question',
    lastMessage: 'Thanks! The S3 cover looks super crisp now.',
    lastMessageAt: '2026-12-20T19:40:00Z',
    unreadCount: 0,
  },
];

const DEMO_MESSAGES: MessageItem[] = [
  {
    id: 'cm-1',
    threadId: 't-1',
    senderId: 'demo-reader',
    senderName: 'Kiran Reader',
    senderRole: 'reader',
    body: 'Hi Admin! I want to publish a 5-chapter Telugu drama serial. Can you grant me Author access?',
    createdAt: '2026-12-21T08:10:00Z',
  },
  {
    id: 'cm-2',
    threadId: 't-1',
    senderId: 'demo-admin',
    senderName: 'Rohan (Admin)',
    senderRole: 'admin',
    body: 'Sure, I have enabled your author workspace! You can now publish directly from your Dashboard.',
    createdAt: '2026-12-21T08:15:00Z',
  },
  {
    id: 'cm-3',
    threadId: 't-2',
    senderId: 'demo-author',
    senderName: 'Demo Author',
    senderRole: 'author',
    body: 'Thanks! The S3 cover looks super crisp now.',
    createdAt: '2026-12-20T19:40:00Z',
  },
];

export function ChatWorkspace({
  currentUserId,
  currentUserName,
  currentRole,
}: {
  currentUserId: string;
  currentUserName: string;
  currentRole: UserRole;
}) {
  const [threads, setThreads] = useState<ThreadItem[]>(DEMO_THREADS);
  const [messages, setMessages] = useState<MessageItem[]>(DEMO_MESSAGES);
  const [activeThreadId, setActiveThreadId] = useState<string>(DEMO_THREADS[0].id);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [newTopic, setNewTopic] = useState('');
  const [showNew, setShowNew] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const client = getDataClient();
    if (!client) return;

    client.models.ChatThread.list({ limit: 50 })
      .then(({ data }) => {
        if (data?.length) {
          const mapped: ThreadItem[] = data.map((t) => ({
            id: t.id,
            participantIds: (t.participantIds ?? []).filter((x): x is string => Boolean(x)),
            participantAName: t.participantAName,
            participantBName: t.participantBName,
            topic: t.topic,
            lastMessage: t.lastMessage ?? '',
            lastMessageAt: t.lastMessageAt ?? t.createdAt ?? '',
            unreadCount: t.unreadCount ?? 0,
          }));
          setThreads(mapped);
          setActiveThreadId(mapped[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const client = getDataClient();
    if (!client || !activeThreadId) return;

    client.models.ChatMessage.listChatMessageByThreadId({ threadId: activeThreadId })
      .then(({ data }) => {
        if (data?.length) {
          setMessages(
            data.map((m) => ({
              id: m.id,
              threadId: m.threadId,
              senderId: m.senderId,
              senderName: m.senderName,
              senderRole: m.senderRole === 'admin' || m.senderRole === 'author' ? m.senderRole : 'reader',
              body: m.body,
              createdAt: m.createdAt ?? '',
            }))
          );
        }
      })
      .catch(() => {});
  }, [activeThreadId]);

  const visibleThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((t) => {
      if (currentRole !== 'admin' && !t.participantIds.includes(currentUserId)) {
        // In demo mode with demo user IDs, still show demo threads if userId starts with demo-
        if (!currentUserId.startsWith('demo-')) return false;
      }
      if (!q) return true;
      return (
        t.topic.toLowerCase().includes(q) ||
        t.participantAName.toLowerCase().includes(q) ||
        t.participantBName.toLowerCase().includes(q)
      );
    });
  }, [threads, search, currentRole, currentUserId]);

  const activeThread = visibleThreads.find((t) => t.id === activeThreadId) ?? visibleThreads[0] ?? null;

  const activeMessages = useMemo(
    () => messages.filter((m) => m.threadId === activeThread?.id),
    [messages, activeThread?.id]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !activeThread) return;

    const newMsg: MessageItem = {
      id: `cm-${Date.now()}`,
      threadId: activeThread.id,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: currentRole,
      body: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, newMsg]);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? { ...t, lastMessage: text, lastMessageAt: newMsg.createdAt, unreadCount: 0 }
          : t
      )
    );
    setDraft('');

    const client = getDataClient();
    if (client) {
      try {
        await client.models.ChatMessage.create({
          threadId: activeThread.id,
          participantIds: activeThread.participantIds,
          senderId: currentUserId,
          senderName: currentUserName,
          senderRole: currentRole,
          body: text,
        });
        await client.models.ChatThread.update({
          id: activeThread.id,
          lastMessage: text,
          lastMessageAt: newMsg.createdAt,
        });
      } catch {
        // Optimistic state kept in demo mode
      }
    }
  }

  async function handleCreateThread(e: React.FormEvent) {
    e.preventDefault();
    const topic = newTopic.trim();
    if (!topic) return;

    const created: ThreadItem = {
      id: `t-${Date.now()}`,
      participantIds: [currentUserId, 'admin'],
      participantAName: currentUserName,
      participantBName: 'Admin Support',
      topic,
      lastMessage: 'Conversation started',
      lastMessageAt: new Date().toISOString(),
      unreadCount: 0,
    };

    setThreads((prev) => [created, ...prev]);
    setActiveThreadId(created.id);
    setNewTopic('');
    setShowNew(false);

    const client = getDataClient();
    if (client) {
      try {
        await client.models.ChatThread.create({
          participantIds: created.participantIds,
          participantAName: created.participantAName,
          participantBName: created.participantBName,
          topic: created.topic,
          lastMessage: created.lastMessage,
          lastMessageAt: created.lastMessageAt,
          unreadCount: 0,
        });
      } catch {
        // Optimistic state kept in demo mode
      }
    }
  }

  return (
    <div className="chat-shell">
      <aside className="chat-sidebar">
        <div className="chat-sidebar-head">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <MessageCircle size={16} /> Messages
            </strong>
            <button type="button" className="adm-btn sm primary" onClick={() => setShowNew(!showNew)}>
              <Plus size={13} /> New
            </button>
          </div>
          {showNew && (
            <form onSubmit={handleCreateThread} style={{ display: 'flex', gap: 6 }}>
              <input
                className="adm-form-input"
                placeholder="Topic (e.g. Story help)..."
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
              />
              <button type="submit" className="adm-btn sm primary">Start</button>
            </form>
          )}
          <div className="adm-search-wrap" style={{ width: '100%' }}>
            <Search size={14} className="adm-search-icon" />
            <input
              type="search"
              className="adm-search-input"
              style={{ width: '100%' }}
              placeholder="Filter threads..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="chat-thread-list">
          {visibleThreads.length === 0 ? (
            <div style={{ padding: 20, fontSize: '0.82rem', color: '#71717a', textAlign: 'center' }}>
              No conversations yet.
            </div>
          ) : (
            visibleThreads.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`chat-thread-btn ${activeThread?.id === t.id ? 'is-active' : ''}`}
                onClick={() => setActiveThreadId(t.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: '0.84rem' }}>{t.participantAName}</strong>
                  {t.unreadCount > 0 && <span className="adm-badge amber">{t.unreadCount}</span>}
                </div>
                <span style={{ fontSize: '0.76rem', color: '#4f46e5', fontWeight: 600 }}>{t.topic}</span>
                <span style={{ fontSize: '0.76rem', color: '#71717a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {t.lastMessage}
                </span>
              </button>
            ))
          )}
        </div>
      </aside>

      <section className="chat-main">
        {activeThread ? (
          <>
            <div className="chat-main-head">
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{activeThread.topic}</div>
                <div style={{ fontSize: '0.76rem', color: '#71717a' }}>
                  {activeThread.participantAName} ↔ {activeThread.participantBName}
                </div>
              </div>
              <span className="adm-badge green">
                <Shield size={11} /> RBAC Scoped
              </span>
            </div>

            <div className="chat-messages">
              {activeMessages.map((m) => {
                const isMine = m.senderId === currentUserId || (currentRole === 'admin' && m.senderRole === 'admin');
                return (
                  <div key={m.id} className={`chat-bubble-row ${isMine ? 'mine' : 'theirs'}`}>
                    <span style={{ fontSize: '0.72rem', color: '#71717a' }}>
                      {m.senderName} · {m.senderRole.toUpperCase()}
                    </span>
                    <div className="chat-bubble">{m.body}</div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form className="chat-compose" onSubmit={handleSend}>
              <input
                className="adm-form-input"
                placeholder="Type a message..."
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button type="submit" className="adm-btn primary">
                <Send size={14} /> Send
              </button>
            </form>
          </>
        ) : (
          <div style={{ margin: 'auto', color: '#71717a', fontSize: '0.9rem' }}>
            Select or start a conversation.
          </div>
        )}
      </section>
    </div>
  );
}

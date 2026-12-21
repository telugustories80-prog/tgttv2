'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Edit3,
  ExternalLink,
  Eye,
  Heart,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  MessageSquare,
  PenLine,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { signOut } from 'aws-amplify/auth';
import { ChatWorkspace } from '@/components/ChatWorkspace';
import { DEMO_STORIES, SITE_CONFIG, getDataClient, storyCoverUrl, type StoryItem } from '@/lib/amplify';
import {
  canAccessAdmin,
  canModerateStory,
  canPublishStory,
  resolveAuthContext,
  type AuthContext,
  type UserRole,
} from '@/lib/rbac';

type DashModule =
  | 'overview'
  | 'shelf'
  | 'my-stories'
  | 'new-story'
  | 'stories'
  | 'users'
  | 'chat'
  | 'messages'
  | 'comments'
  | 'profile'
  | 'platform';

type Timeframe = '7d' | '30d' | '90d';

interface UserRow {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  authorRequestedAt?: string | null;
}

interface MessageRow {
  id: string;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  adminReply?: string | null;
  createdAt: string;
}

interface CommentRow {
  id: string;
  storyId: string;
  storyTitle: string;
  storySlug: string;
  authorName: string;
  body: string;
  status: 'visible' | 'hidden';
  createdAt: string;
}

const DEMO_USERS: UserRow[] = [
  { id: 'u-1', name: 'Rohan (Admin)', email: 'no-reply@telugugaystories.in', phone: '+91 90000 00001', role: 'admin', authorRequestedAt: null },
  { id: 'u-2', name: 'Demo Author', email: 'author@telugugaystories.in', phone: '+91 90000 00002', role: 'author', authorRequestedAt: null },
  { id: 'u-3', name: 'Kiran Reader', email: 'kiran@example.com', phone: null, role: 'reader', authorRequestedAt: '2026-12-20T09:15:00Z' },
];

const DEMO_MESSAGES: MessageRow[] = [
  {
    id: 'm-1',
    name: 'Arjun',
    email: 'arjun@example.com',
    message: 'Hi admin, I would like to submit a 4-part Telugu romance serial. Can you enable author access for my account?',
    isRead: false,
    adminReply: '',
    createdAt: '2026-12-21T06:40:00Z',
  },
  {
    id: 'm-2',
    name: 'Vikram',
    email: 'vikram@example.com',
    message: 'Love the new white UI and mobile reading layout! Works super fast on Android.',
    isRead: true,
    adminReply: 'Thank you for reading and sharing feedback!',
    createdAt: '2026-12-20T17:10:00Z',
  },
];

const DEMO_COMMENTS: CommentRow[] = [
  {
    id: 'c-1',
    storyId: '1',
    storyTitle: 'Echoes of Yesterday',
    storySlug: 'echoes-of-yesterday-demo',
    authorName: 'Kiran Reader',
    body: 'Beautifully written — waiting for the next chapter!',
    status: 'visible',
    createdAt: '2026-12-20T18:20:00Z',
  },
];

const CHART_SERIES: Record<Timeframe, { label: string; views: number; reads: number }[]> = {
  '7d': [
    { label: 'Mon', views: 120, reads: 84 },
    { label: 'Tue', views: 165, reads: 112 },
    { label: 'Wed', views: 148, reads: 105 },
    { label: 'Thu', views: 210, reads: 149 },
    { label: 'Fri', views: 245, reads: 178 },
    { label: 'Sat', views: 310, reads: 224 },
    { label: 'Sun', views: 288, reads: 205 },
  ],
  '30d': [
    { label: 'W1', views: 680, reads: 470 },
    { label: 'W2', views: 890, reads: 620 },
    { label: 'W3', views: 1040, reads: 740 },
    { label: 'W4', views: 1320, reads: 945 },
  ],
  '90d': [
    { label: 'Oct', views: 2400, reads: 1650 },
    { label: 'Nov', views: 3350, reads: 2380 },
    { label: 'Dec', views: 4480, reads: 3190 },
  ],
};

const GENRE_COLORS = ['#09090b', '#4f46e5', '#059669', '#d97706', '#e11d48'];

const RBAC_MATRIX: { capability: string; reader: boolean; author: boolean; admin: boolean }[] = [
  { capability: 'Browse & Read Published Stories', reader: true, author: true, admin: true },
  { capability: 'Save Bookmarks & Reading Shelf', reader: true, author: true, admin: true },
  { capability: 'Live Chat (Scoped to Own Threads)', reader: true, author: true, admin: true },
  { capability: 'Create & Publish Own Stories (Dashboard)', reader: false, author: true, admin: true },
  { capability: 'Edit / Unpublish Own Stories', reader: false, author: true, admin: true },
  { capability: 'Moderate All Stories & Comments', reader: false, author: false, admin: true },
  { capability: 'Manage Users, Roles & Author Approvals', reader: false, author: false, admin: true },
  { capability: 'View All Support Chats & Contact Inbox', reader: false, author: false, admin: true },
  { capability: 'AWS Amplify Stack & Migration Controls', reader: false, author: false, admin: true },
];

function Sparkline({ points, color }: { points: number[]; color: string }) {
  const max = Math.max(...points, 1);
  const min = Math.min(...points, 0);
  const span = Math.max(max - min, 1);
  const coords = points
    .map((v, idx) => {
      const x = (idx / Math.max(points.length - 1, 1)) * 80 + 2;
      const y = 28 - ((v - min) / span) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 84 32" className="adm-sparkline" aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" points={coords} />
    </svg>
  );
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function RbacDashboard({ requireAdmin = false }: { requireAdmin?: boolean }) {
  const [authCtx, setAuthCtx] = useState<AuthContext | null>(null);
  const [demoRole, setDemoRole] = useState<UserRole>(requireAdmin ? 'admin' : 'author');
  const [activeTab, setActiveTab] = useState<DashModule>('overview');
  const [timeframe, setTimeframe] = useState<Timeframe>('7d');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stories, setStories] = useState<StoryItem[]>(DEMO_STORIES);
  const [savedIds, setSavedIds] = useState<string[]>(['1']);
  const [users, setUsers] = useState<UserRow[]>(DEMO_USERS);
  const [messages, setMessages] = useState<MessageRow[]>(DEMO_MESSAGES);
  const [comments, setComments] = useState<CommentRow[]>(DEMO_COMMENTS);
  const [authorRequested, setAuthorRequested] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<MessageRow | null>(null);
  const [replyText, setReplyText] = useState('');
  const [editingStory, setEditingStory] = useState<StoryItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editStatus, setEditStatus] = useState<'published' | 'draft'>('published');

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Romance');
  const [newExcerpt, setNewExcerpt] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newStatus, setNewStatus] = useState<'published' | 'draft'>('published');
  const [toast, setToast] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3000);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    const client = getDataClient();
    if (!client) {
      setIsConnected(false);
      setLoading(false);
      return;
    }

    setIsConnected(true);
    try {
      const [storiesRes, usersRes, msgRes, commentsRes] = await Promise.allSettled([
        client.models.Story.list({ limit: 100 }),
        client.models.UserProfile.list({ limit: 100 }),
        client.models.ContactMessage.list({ limit: 100 }),
        client.models.Comment.list({ limit: 100 }),
      ]);

      if (storiesRes.status === 'fulfilled' && storiesRes.value.data?.length) {
        setStories(
          storiesRes.value.data.map((s) => ({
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
            createdAt: s.createdAt ?? '',
          }))
        );
      }

      if (usersRes.status === 'fulfilled' && usersRes.value.data?.length) {
        setUsers(
          usersRes.value.data.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            phone: u.phone,
            role: u.role === 'admin' || u.role === 'author' ? u.role : 'reader',
            authorRequestedAt: u.authorRequestedAt,
          }))
        );
      }

      if (msgRes.status === 'fulfilled' && msgRes.value.data?.length) {
        setMessages(
          msgRes.value.data.map((m) => ({
            id: m.id,
            name: m.name,
            email: m.email,
            message: m.message,
            isRead: Boolean(m.isRead),
            adminReply: m.adminReply ?? '',
            createdAt: m.createdAt ?? '',
          }))
        );
      }

      if (commentsRes.status === 'fulfilled' && commentsRes.value.data?.length) {
        setComments(
          commentsRes.value.data.map((c) => ({
            id: c.id,
            storyId: c.storyId,
            storyTitle: c.storyTitle ?? 'Story',
            storySlug: c.storySlug ?? '',
            authorName: c.authorName,
            body: c.body,
            status: c.status === 'hidden' ? 'hidden' : 'visible',
            createdAt: c.createdAt ?? '',
          }))
        );
      }
    } catch {
      // Keep demo/existing state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    resolveAuthContext().then(setAuthCtx);
    loadData();
  }, [loadData]);

  const effectiveRole: UserRole = authCtx?.isAmplifyLive ? authCtx.role : demoRole;
  const isAdmin = canAccessAdmin(effectiveRole);
  const canPublish = canPublishStory(effectiveRole);
  const activeUserId = authCtx?.isAmplifyLive ? authCtx.userId : `demo-${effectiveRole}`;
  const activeUserName = authCtx?.isAmplifyLive
    ? authCtx.displayName
    : effectiveRole === 'admin'
    ? 'Rohan (Admin)'
    : effectiveRole === 'author'
    ? 'Demo Author'
    : 'Kiran Reader';

  const myStories = useMemo(
    () =>
      stories.filter(
        (s) => isAdmin || s.authorId === activeUserId || (effectiveRole === 'author' && s.authorId === 'demo-author')
      ),
    [stories, isAdmin, activeUserId, effectiveRole]
  );

  const categories = useMemo(() => {
    const set = new Set(stories.map((s) => s.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [stories]);

  const filteredStories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stories.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.authorName.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q)
      );
    });
  }, [stories, search, statusFilter, categoryFilter]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.role.toLowerCase().includes(q)
    );
  }, [users, search]);

  const filteredMessages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q) || m.message.toLowerCase().includes(q)
    );
  }, [messages, search]);

  const stats = useMemo(() => {
    const scope = isAdmin ? stories : myStories;
    const published = scope.filter((s) => s.status === 'published').length;
    const drafts = scope.length - published;
    const totalViews = scope.reduce((acc, s) => acc + (s.views || 0), 0);
    const totalLikes = scope.reduce((acc, s) => acc + (s.likesCount || 0), 0);
    const totalComments = scope.reduce((acc, s) => acc + (s.commentsCount || 0), 0);
    const unreadMessages = messages.filter((m) => !m.isRead).length;
    const pendingAuthors = users.filter((u) => u.role === 'reader' && u.authorRequestedAt).length;

    const categoryMap = new Map<string, number>();
    stories.forEach((s) => categoryMap.set(s.category, (categoryMap.get(s.category) ?? 0) + 1));
    const categoryBreakdown = Array.from(categoryMap.entries())
      .map(([name, count], idx) => ({
        name,
        count,
        pct: stories.length ? Math.round((count / stories.length) * 100) : 0,
        color: GENRE_COLORS[idx % GENRE_COLORS.length],
      }))
      .sort((a, b) => b.count - a.count);

    return {
      scopeCount: scope.length,
      published,
      drafts,
      totalViews,
      totalLikes,
      totalComments,
      unreadMessages,
      pendingAuthors,
      categoryBreakdown,
    };
  }, [isAdmin, stories, myStories, messages, users]);

  const chartGeometry = useMemo(() => {
    const data = CHART_SERIES[timeframe];
    const width = 560;
    const height = 180;
    const maxVal = Math.max(...data.map((d) => d.views), 1);
    const stepX = width / Math.max(data.length - 1, 1);

    const viewPts = data.map((d, i) => ({
      x: i * stepX,
      y: height - (d.views / maxVal) * (height - 24) - 10,
      ...d,
    }));
    const readPts = data.map((d, i) => ({
      x: i * stepX,
      y: height - (d.reads / maxVal) * (height - 24) - 10,
    }));

    const viewLine = viewPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const readLine = readPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath = `M 0,${height} L ${viewPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')} L ${width},${height} Z`;

    return { viewPts, readPts, viewLine, readLine, areaPath, width, height };
  }, [timeframe]);

  const donutSegments = useMemo(() => {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return stats.categoryBreakdown.map((item) => {
      const length = (item.pct / 100) * circumference;
      const seg = { ...item, length, offset, circumference, radius };
      offset += length;
      return seg;
    });
  }, [stats.categoryBreakdown]);

  async function toggleStoryStatus(story: StoryItem) {
    if (!canModerateStory(effectiveRole, story.authorId, activeUserId)) {
      showToast('RBAC denied: you can only modify your own stories.');
      return;
    }
    const nextStatus = story.status === 'published' ? 'draft' : 'published';
    setStories((prev) => prev.map((s) => (s.id === story.id ? { ...s, status: nextStatus } : s)));
    const client = getDataClient();
    if (client && authCtx?.isAmplifyLive) {
      try {
        await client.models.Story.update({ id: story.id, status: nextStatus });
      } catch {
        // Keep optimistic UI
      }
    }
    showToast(`"${story.title}" marked as ${nextStatus}.`);
  }

  function openEditStory(story: StoryItem) {
    if (!canModerateStory(effectiveRole, story.authorId, activeUserId)) {
      showToast('RBAC denied: you can only edit your own stories.');
      return;
    }
    setEditingStory(story);
    setEditTitle(story.title);
    setEditCategory(story.category);
    setEditStatus(story.status);
  }

  async function saveStoryEdit() {
    if (!editingStory) return;
    const updated: StoryItem = {
      ...editingStory,
      title: editTitle.trim() || editingStory.title,
      category: editCategory.trim() || editingStory.category,
      status: editStatus,
    };
    setStories((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    const client = getDataClient();
    if (client && authCtx?.isAmplifyLive) {
      try {
        await client.models.Story.update({
          id: updated.id,
          title: updated.title,
          category: updated.category,
          status: updated.status,
        });
      } catch {
        // Ignore
      }
    }
    setEditingStory(null);
    showToast(`Saved changes to "${updated.title}".`);
  }

  async function handleCreateStory(e: React.FormEvent) {
    e.preventDefault();
    if (!canPublish) {
      showToast('RBAC denied: Author or Admin role required.');
      return;
    }
    const slug = `${newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;
    const created: StoryItem = {
      id: `story-${Date.now()}`,
      title: newTitle.trim(),
      slug,
      excerpt: newExcerpt.trim(),
      body: newBody.trim(),
      category: newCategory.trim() || 'General',
      coverImage: null,
      readTimeMinutes: Math.max(1, Math.ceil(newBody.trim().split(/\s+/).length / 200)),
      status: newStatus,
      views: 0,
      likesCount: 0,
      commentsCount: 0,
      authorId: activeUserId,
      authorName: activeUserName,
      createdAt: new Date().toISOString(),
    };
    setStories((prev) => [created, ...prev]);
    const client = getDataClient();
    if (client && authCtx?.isAmplifyLive) {
      try {
        await client.models.Story.create({
          title: created.title,
          slug: created.slug,
          excerpt: created.excerpt,
          body: created.body,
          category: created.category,
          readTimeMinutes: created.readTimeMinutes,
          status: created.status,
          authorId: created.authorId,
          authorName: created.authorName,
          publishedAt: new Date().toISOString(),
        });
      } catch {
        // Ignore
      }
    }
    setNewTitle('');
    setNewExcerpt('');
    setNewBody('');
    setActiveTab('my-stories');
    showToast(`Story "${created.title}" saved as ${created.status}!`);
  }

  async function deleteStory(storyId: string) {
    const target = stories.find((s) => s.id === storyId);
    if (!target || !canModerateStory(effectiveRole, target.authorId, activeUserId)) {
      showToast('RBAC denied.');
      return;
    }
    setStories((prev) => prev.filter((s) => s.id !== storyId));
    setConfirmDeleteId(null);
    const client = getDataClient();
    if (client && authCtx?.isAmplifyLive) {
      try {
        await client.models.Story.delete({ id: storyId });
      } catch {
        // Ignore
      }
    }
    showToast(`Deleted "${target.title}".`);
  }

  async function updateUserRole(user: UserRow, role: UserRole) {
    if (!isAdmin) {
      showToast('RBAC denied: Admin role required.');
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role } : u)));
    const client = getDataClient();
    if (client && authCtx?.isAmplifyLive) {
      try {
        await client.models.UserProfile.update({ id: user.id, role });
      } catch {
        // Ignore
      }
    }
    showToast(`Updated ${user.name} role to ${role.toUpperCase()}.`);
  }

  async function toggleMessageRead(msg: MessageRow) {
    if (!isAdmin) return;
    const nextRead = !msg.isRead;
    setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, isRead: nextRead } : m)));
    if (selectedMessage?.id === msg.id) {
      setSelectedMessage({ ...msg, isRead: nextRead });
    }
    const client = getDataClient();
    if (client && authCtx?.isAmplifyLive) {
      try {
        await client.models.ContactMessage.update({ id: msg.id, isRead: nextRead });
      } catch {
        // Ignore
      }
    }
    showToast(nextRead ? 'Marked message as read.' : 'Marked message as unread.');
  }

  async function saveMessageReply() {
    if (!selectedMessage || !isAdmin) return;
    const trimmed = replyText.trim();
    setMessages((prev) =>
      prev.map((m) => (m.id === selectedMessage.id ? { ...m, isRead: true, adminReply: trimmed } : m))
    );
    const client = getDataClient();
    if (client && authCtx?.isAmplifyLive) {
      try {
        await client.models.ContactMessage.update({ id: selectedMessage.id, isRead: true, adminReply: trimmed });
      } catch {
        // Ignore
      }
    }
    setSelectedMessage(null);
    setReplyText('');
    showToast('Reply saved and message marked read.');
  }

  async function toggleCommentVisibility(comment: CommentRow) {
    if (!isAdmin) return;
    const nextStatus = comment.status === 'visible' ? 'hidden' : 'visible';
    setComments((prev) => prev.map((c) => (c.id === comment.id ? { ...c, status: nextStatus } : c)));
    const client = getDataClient();
    if (client && authCtx?.isAmplifyLive) {
      try {
        await client.models.Comment.update({ id: comment.id, status: nextStatus });
      } catch {
        // Ignore
      }
    }
    showToast(`Comment ${nextStatus === 'visible' ? 'restored' : 'hidden'}.`);
  }

  async function deleteComment(commentId: string) {
    if (!isAdmin) return;
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    const client = getDataClient();
    if (client && authCtx?.isAmplifyLive) {
      try {
        await client.models.Comment.delete({ id: commentId });
      } catch {
        // Ignore
      }
    }
    showToast('Comment removed.');
  }

  function toggleBookmark(storyId: string) {
    setSavedIds((prev) => (prev.includes(storyId) ? prev.filter((id) => id !== storyId) : [...prev, storyId]));
    showToast(savedIds.includes(storyId) ? 'Removed from Reading Shelf.' : 'Saved to Reading Shelf.');
  }

  // Strict Auth & RBAC Gates when Amplify Auth is Live
  if (authCtx && authCtx.isAmplifyLive && !authCtx.authenticated) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#fafafa' }}>
        <div className="adm-card" style={{ maxWidth: 440, textAlign: 'center', display: 'grid', gap: 12, padding: 28 }}>
          <div style={{ margin: '0 auto', width: 44, height: 44, borderRadius: 12, background: '#f4f4f5', display: 'grid', placeItems: 'center' }}>
            <Lock size={20} />
          </div>
          <h1 style={{ margin: 0, fontSize: '1.25rem' }}>Sign In Required</h1>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            Sign in to access your role-based dashboard, story workspace, and live chat.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 6 }}>
            <Link href="/login" className="adm-btn primary">Sign In</Link>
            <Link href="/signup" className="adm-btn">Create Account</Link>
          </div>
        </div>
      </div>
    );
  }

  if (requireAdmin && authCtx && authCtx.isAmplifyLive && !canAccessAdmin(authCtx.role)) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#fafafa' }}>
        <div className="adm-card" style={{ maxWidth: 440, textAlign: 'center', display: 'grid', gap: 12, padding: 28 }}>
          <div style={{ margin: '0 auto', width: 44, height: 44, borderRadius: 12, background: '#fef2f2', color: '#dc2626', display: 'grid', placeItems: 'center' }}>
            <Lock size={20} />
          </div>
          <h1 style={{ margin: 0, fontSize: '1.25rem' }}>403 · Admin Role Required</h1>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            Strict RBAC is enforced. Your role (<strong>{authCtx.role}</strong>) does not have Admin Studio permissions.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 6 }}>
            <Link href="/dashboard" className="adm-btn primary">Open My Dashboard</Link>
            <Link href="/" className="adm-btn">Back to Library</Link>
          </div>
        </div>
      </div>
    );
  }

  const navGroups: {
    group: string;
    items: { id: DashModule; label: string; icon: React.ReactNode; count?: number; roles: UserRole[] }[];
  }[] = [
    {
      group: 'Workspace',
      items: [
        { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} />, roles: ['reader', 'author', 'admin'] },
        { id: 'shelf', label: 'Reading Shelf', icon: <Bookmark size={16} />, count: savedIds.length, roles: ['reader', 'author', 'admin'] },
        { id: 'chat', label: 'Live Chat', icon: <MessageCircle size={16} />, roles: ['reader', 'author', 'admin'] },
        { id: 'profile', label: 'Profile & RBAC', icon: <UserCheck size={16} />, roles: ['reader', 'author', 'admin'] },
      ],
    },
    {
      group: 'Author Studio',
      items: [
        { id: 'my-stories', label: 'My Stories', icon: <BookOpen size={16} />, count: myStories.length, roles: ['author', 'admin'] },
        { id: 'new-story', label: 'New Story', icon: <PenLine size={16} />, roles: ['author', 'admin'] },
      ],
    },
    {
      group: 'Admin Control (RBAC)',
      items: [
        { id: 'stories', label: 'All Stories', icon: <BookOpen size={16} />, count: stories.length, roles: ['admin'] },
        { id: 'users', label: 'Users & Roles', icon: <Users size={16} />, count: users.length, roles: ['admin'] },
        { id: 'messages', label: 'Contact Inbox', icon: <Mail size={16} />, count: stats.unreadMessages || undefined, roles: ['admin'] },
        { id: 'comments', label: 'Comments', icon: <MessageSquare size={16} />, count: comments.length, roles: ['admin'] },
        { id: 'platform', label: 'Platform & AWS', icon: <Server size={16} />, roles: ['admin'] },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const currentModule = allItems.find((m) => m.id === activeTab);
  const isModuleAllowed = currentModule ? currentModule.roles.includes(effectiveRole) : true;
  const activeTitle = currentModule?.label ?? 'Overview';

  return (
    <div className="adm-shell">
      <aside className={`adm-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="adm-brand">
          <Link href="/" className="adm-brand-link">
            <img src="/assets/img/logo.svg" alt={SITE_CONFIG.appName} className="adm-brand-logo" />
            <div className="adm-brand-meta">
              <span className="adm-brand-title">StoryHub RBAC</span>
              <span className="adm-brand-sub">{effectiveRole.toUpperCase()} WORKSPACE</span>
            </div>
          </Link>
          <button type="button" className="adm-menu-btn" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)}>
            <X size={16} />
          </button>
        </div>

        <nav className="adm-nav-group" aria-label="Dashboard navigation" style={{ overflowY: 'auto' }}>
          {navGroups.map((grp) => {
            const visibleItems = grp.items.filter((it) => it.roles.includes(effectiveRole));
            if (visibleItems.length === 0) return null;
            return (
              <div key={grp.group} style={{ display: 'grid', gap: 3, marginBottom: 8 }}>
                <div className="adm-nav-label">{grp.group}</div>
                {visibleItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`adm-nav-btn ${activeTab === item.id ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                  >
                    <span className="adm-nav-left">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.count !== undefined && <span className="adm-nav-count">{item.count}</span>}
                  </button>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="adm-sidebar-footer">
          {!authCtx?.isAmplifyLive && (
            <div style={{ display: 'grid', gap: 4 }}>
              <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#71717a', textTransform: 'uppercase' }}>
                Demo RBAC Role Switcher
              </span>
              <select
                aria-label="Switch Demo RBAC Role"
                className="adm-select"
                value={demoRole}
                onChange={(e) => {
                  const next = e.target.value as UserRole;
                  setDemoRole(next);
                  const allowed = allItems.find((i) => i.id === activeTab)?.roles.includes(next);
                  if (!allowed) setActiveTab('overview');
                  showToast(`Switched RBAC preview to ${next.toUpperCase()}.`);
                }}
              >
                <option value="reader">Reader (Restricted)</option>
                <option value="author">Author (Own Stories + Chat)</option>
                <option value="admin">Admin (Full Control)</option>
              </select>
            </div>
          )}
          <Link href="/" className="adm-side-link">
            <ExternalLink size={15} />
            <span>View Live Site</span>
          </Link>
          {authCtx?.isAmplifyLive && (
            <button
              type="button"
              className="adm-side-link"
              style={{ cursor: 'pointer', fontFamily: 'inherit' }}
              onClick={async () => {
                await signOut();
                setAuthCtx({ ...authCtx, authenticated: false });
              }}
            >
              <LogOut size={15} />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button type="button" className="adm-menu-btn" aria-label="Open menu" onClick={() => setSidebarOpen(true)}>
              <Menu size={18} />
            </button>
            <div className="adm-breadcrumb">
              <span className={`adm-badge ${effectiveRole === 'admin' ? 'blue' : effectiveRole === 'author' ? 'green' : 'zinc'}`}>
                {effectiveRole.toUpperCase()}
              </span>
              <ChevronRight size={14} />
              <strong>{activeTitle}</strong>
            </div>
          </div>

          <div className="adm-topbar-actions">
            <div className="adm-search-wrap">
              <Search size={15} className="adm-search-icon" />
              <input
                ref={searchRef}
                type="search"
                className="adm-search-input"
                placeholder="Quick search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <span className="adm-kbd">Ctrl K</span>
            </div>
            <button
              type="button"
              className="adm-btn"
              onClick={() => {
                loadData();
                showToast('Dashboard synced.');
              }}
            >
              <RefreshCw size={14} />
              <span>{loading ? 'Syncing...' : 'Sync'}</span>
            </button>
            {canPublish && (
              <button type="button" className="adm-btn primary" onClick={() => setActiveTab('new-story')}>
                <Plus size={15} />
                <span>New Story</span>
              </button>
            )}
          </div>
        </header>

        <div className="adm-content">
          <div className="adm-page-head">
            <div>
              <h1>{activeTitle}</h1>
              <p>
                Signed in as <strong>{activeUserName}</strong> · Strict RBAC active ({effectiveRole.toUpperCase()}).
              </p>
            </div>
            <span className="adm-status-pill">
              <span className={`adm-status-dot ${isConnected ? '' : 'demo'}`} />
              {isConnected ? 'Amplify Data Live' : 'Demo RBAC Preview Mode'}
            </span>
          </div>

          {!isModuleAllowed ? (
            <div className="adm-card" style={{ textAlign: 'center', padding: 40, display: 'grid', gap: 10 }}>
              <Lock size={26} style={{ margin: '0 auto', color: '#dc2626' }} />
              <h2 style={{ margin: 0 }}>403 · Insufficient RBAC Permissions</h2>
              <p className="muted" style={{ margin: 0 }}>
                Your current role (<strong>{effectiveRole}</strong>) cannot access <strong>{activeTitle}</strong>.
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <>
                  <div className="adm-kpi-grid">
                    <div className="adm-card adm-kpi-card">
                      <div className="adm-kpi-top">
                        <span className="adm-kpi-label">{isAdmin ? 'Total Stories' : effectiveRole === 'author' ? 'My Stories' : 'Saved Shelf'}</span>
                        <span className="adm-kpi-icon indigo"><BookOpen size={16} /></span>
                      </div>
                      <div className="adm-kpi-bottom">
                        <div>
                          <div className="adm-kpi-value">{effectiveRole === 'reader' ? savedIds.length : stats.scopeCount}</div>
                          <div className="adm-kpi-sub">
                            <span className="adm-badge green"><TrendingUp size={11} /> {stats.published} live</span>
                            <span>{stats.drafts} drafts</span>
                          </div>
                        </div>
                        <Sparkline points={[2, 3, 2, 4, 4, 5, stats.scopeCount]} color="#4f46e5" />
                      </div>
                    </div>

                    <div className="adm-card adm-kpi-card">
                      <div className="adm-kpi-top">
                        <span className="adm-kpi-label">{effectiveRole === 'reader' ? 'Available Stories' : 'Total Views'}</span>
                        <span className="adm-kpi-icon emerald"><Eye size={16} /></span>
                      </div>
                      <div className="adm-kpi-bottom">
                        <div>
                          <div className="adm-kpi-value">
                            {effectiveRole === 'reader' ? stories.filter((s) => s.status === 'published').length : stats.totalViews.toLocaleString()}
                          </div>
                          <div className="adm-kpi-sub">
                            <span className="adm-badge green"><ArrowUpRight size={11} /> +18.4%</span>
                            <span>this week</span>
                          </div>
                        </div>
                        <Sparkline points={[120, 165, 148, 210, 245, 310, 288]} color="#059669" />
                      </div>
                    </div>

                    <div className="adm-card adm-kpi-card">
                      <div className="adm-kpi-top">
                        <span className="adm-kpi-label">Engagement</span>
                        <span className="adm-kpi-icon rose"><Heart size={16} /></span>
                      </div>
                      <div className="adm-kpi-bottom">
                        <div>
                          <div className="adm-kpi-value">{stats.totalLikes + stats.totalComments}</div>
                          <div className="adm-kpi-sub">
                            <span>{stats.totalLikes} likes</span>
                            <span>·</span>
                            <span>{stats.totalComments} comments</span>
                          </div>
                        </div>
                        <Sparkline points={[4, 7, 6, 9, 12, 11, 16]} color="#e11d48" />
                      </div>
                    </div>

                    <div className="adm-card adm-kpi-card">
                      <div className="adm-kpi-top">
                        <span className="adm-kpi-label">{isAdmin ? 'Admin Queue' : 'Access Level'}</span>
                        <span className="adm-kpi-icon amber"><Sparkles size={16} /></span>
                      </div>
                      <div className="adm-kpi-bottom">
                        <div>
                          <div className="adm-kpi-value">
                            {isAdmin ? stats.unreadMessages + stats.pendingAuthors : effectiveRole.toUpperCase()}
                          </div>
                          <div className="adm-kpi-sub">
                            {isAdmin ? (
                              <>
                                <span className="adm-badge amber">{stats.unreadMessages} unread</span>
                                <span>{stats.pendingAuthors} reqs</span>
                              </>
                            ) : (
                              <span>{canPublish ? 'Can publish + chat' : 'Read + chat only'}</span>
                            )}
                          </div>
                        </div>
                        <Sparkline points={[3, 2, 4, 2, 3, 1, 4]} color="#d97706" />
                      </div>
                    </div>
                  </div>

                  <div className="adm-split-grid">
                    <section className="adm-card">
                      <div className="adm-card-head">
                        <div>
                          <h2>Traffic &amp; Completed Reads</h2>
                          <p className="adm-card-sub">
                            {hoverIdx !== null
                              ? `${chartGeometry.viewPts[hoverIdx].label}: ${chartGeometry.viewPts[hoverIdx].views} views · ${CHART_SERIES[timeframe][hoverIdx].reads} reads`
                              : 'Hover any point to inspect reader volume'}
                          </p>
                        </div>
                        <div className="adm-tabs">
                          {(['7d', '30d', '90d'] as const).map((tf) => (
                            <button
                              key={tf}
                              type="button"
                              className={`adm-tab ${timeframe === tf ? 'is-active' : ''}`}
                              onClick={() => {
                                setTimeframe(tf);
                                setHoverIdx(null);
                              }}
                            >
                              {tf.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="adm-chart-box">
                        <svg viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height + 24}`} className="adm-chart-svg">
                          <defs>
                            <linearGradient id="admAreaGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.24" />
                              <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
                            </linearGradient>
                          </defs>
                          {[0.25, 0.5, 0.75, 1].map((g) => (
                            <line key={g} x1={0} x2={chartGeometry.width} y1={chartGeometry.height * g} y2={chartGeometry.height * g} stroke="#f4f4f5" strokeWidth="1" />
                          ))}
                          <path d={chartGeometry.areaPath} fill="url(#admAreaGrad)" />
                          <polyline fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={chartGeometry.viewLine} />
                          <polyline fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" points={chartGeometry.readLine} />
                          {chartGeometry.viewPts.map((pt, i) => (
                            <g key={pt.label} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} style={{ cursor: 'pointer' }}>
                              <circle cx={pt.x} cy={pt.y} r={hoverIdx === i ? 6 : 4} fill="#ffffff" stroke="#4f46e5" strokeWidth="2.5" />
                              <text x={pt.x} y={chartGeometry.height + 18} textAnchor="middle" fontSize="11" fill="#71717a">{pt.label}</text>
                            </g>
                          ))}
                        </svg>
                        <div className="adm-chart-legend">
                          <span><span className="adm-legend-dot" style={{ background: '#4f46e5' }} />Page Views</span>
                          <span><span className="adm-legend-dot" style={{ background: '#10b981' }} />Completed Reads</span>
                        </div>
                      </div>
                    </section>

                    <section className="adm-card" style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
                      <div className="adm-card-head" style={{ marginBottom: 0 }}>
                        <div>
                          <h2>Genre Share</h2>
                          <p className="adm-card-sub">Catalog breakdown across categories</p>
                        </div>
                        <ShieldCheck size={18} />
                      </div>
                      <div className="adm-donut-layout">
                        <svg viewBox="0 0 132 132" className="adm-donut-svg">
                          <circle cx="66" cy="66" r="52" fill="none" stroke="#f4f4f5" strokeWidth="16" />
                          {donutSegments.map((seg) => (
                            <circle
                              key={seg.name}
                              cx="66"
                              cy="66"
                              r={seg.radius}
                              fill="none"
                              stroke={seg.color}
                              strokeWidth="16"
                              strokeDasharray={`${seg.length} ${seg.circumference - seg.length}`}
                              strokeDashoffset={-seg.offset}
                              transform="rotate(-90 66 66)"
                            />
                          ))}
                          <text x="66" y="64" textAnchor="middle" fontSize="20" fontWeight="700" fill="#09090b">{stories.length}</text>
                          <text x="66" y="80" textAnchor="middle" fontSize="10" fill="#71717a">STORIES</text>
                        </svg>
                        <div className="adm-donut-legend">
                          {stats.categoryBreakdown.map((cat) => (
                            <div key={cat.name} className="adm-donut-row">
                              <span style={{ display: 'inline-flex', alignItems: 'center', fontWeight: 500 }}>
                                <span className="adm-legend-dot" style={{ background: cat.color }} />
                                {cat.name}
                              </span>
                              <span style={{ color: '#71717a' }}>{cat.count} ({cat.pct}%)</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                </>
              )}

              {activeTab === 'shelf' && (
                <section className="adm-card" style={{ display: 'grid', gap: 14 }}>
                  <div className="adm-card-head" style={{ marginBottom: 0 }}>
                    <div>
                      <h2>Reading Shelf &amp; Library</h2>
                      <p className="adm-card-sub">Bookmark stories to read anytime</p>
                    </div>
                    <Link href="/" className="adm-btn sm">Open Full Library</Link>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
                    {stories.filter((s) => s.status === 'published').map((s, idx) => {
                      const saved = savedIds.includes(s.id);
                      return (
                        <div key={s.id} className="adm-card" style={{ padding: 12, display: 'grid', gap: 8 }}>
                          <img src={storyCoverUrl(s.coverImage, idx)} alt={s.title} style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 8 }} />
                          <strong>{s.title}</strong>
                          <span style={{ fontSize: '0.78rem', color: '#71717a' }}>{s.category} · By {s.authorName}</span>
                          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                            <Link href={`/story/${s.slug}`} className="adm-btn sm primary" style={{ flex: 1 }}>Read</Link>
                            <button type="button" className="adm-btn sm" onClick={() => toggleBookmark(s.id)}>
                              {saved ? 'Saved' : 'Save'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {activeTab === 'my-stories' && (
                <section className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h2>My Stories</h2>
                      <p className="adm-card-sub">RBAC-scoped to stories you own (or all if Admin)</p>
                    </div>
                    <button type="button" className="adm-btn sm primary" onClick={() => setActiveTab('new-story')}>
                      <Plus size={14} /> New Story
                    </button>
                  </div>
                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Story</th>
                          <th>Genre</th>
                          <th>Status</th>
                          <th>Metrics</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myStories.map((s, idx) => (
                          <tr key={s.id}>
                            <td>
                              <div className="adm-story-cell">
                                <img src={storyCoverUrl(s.coverImage, idx)} alt={s.title} className="adm-thumb" />
                                <div>
                                  <div style={{ fontWeight: 600 }}>{s.title}</div>
                                  <div style={{ fontSize: '0.76rem', color: '#71717a' }}>/{s.slug}</div>
                                </div>
                              </div>
                            </td>
                            <td><span className="adm-badge zinc">{s.category}</span></td>
                            <td><span className={`adm-badge ${s.status === 'published' ? 'green' : 'amber'}`}>{s.status}</span></td>
                            <td style={{ fontSize: '0.8rem', color: '#52525b' }}>{s.views} views · {s.likesCount} likes</td>
                            <td>
                              <div className="adm-row-actions">
                                <button type="button" className="adm-btn sm" onClick={() => openEditStory(s)}><Edit3 size={13} /> Edit</button>
                                <button type="button" className="adm-btn sm" onClick={() => toggleStoryStatus(s)}>
                                  {s.status === 'published' ? 'Set Draft' : 'Publish'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {activeTab === 'new-story' && (
                <section className="adm-card" style={{ maxWidth: 820 }}>
                  <div className="adm-card-head">
                    <div>
                      <h2>New Story Composer</h2>
                      <p className="adm-card-sub">Create and publish directly inside the Dashboard</p>
                    </div>
                  </div>
                  <form onSubmit={handleCreateStory} style={{ display: 'grid', gap: 14 }}>
                    <div>
                      <label htmlFor="dash-new-title" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Title</label>
                      <input id="dash-new-title" className="adm-form-input" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required maxLength={190} placeholder="Story title" />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div>
                        <label htmlFor="dash-new-cat" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Category</label>
                        <input id="dash-new-cat" className="adm-form-input" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} required maxLength={80} />
                      </div>
                      <div>
                        <label htmlFor="dash-new-status" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Publish Status</label>
                        <select id="dash-new-status" className="adm-form-input" value={newStatus} onChange={(e) => setNewStatus(e.target.value as 'published' | 'draft')}>
                          <option value="published">Published</option>
                          <option value="draft">Draft</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="dash-new-exc" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Excerpt</label>
                      <input id="dash-new-exc" className="adm-form-input" value={newExcerpt} onChange={(e) => setNewExcerpt(e.target.value)} required maxLength={350} placeholder="Short summary" />
                    </div>
                    <div>
                      <label htmlFor="dash-new-body" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>Story Manuscript</label>
                      <textarea id="dash-new-body" className="adm-form-input" rows={10} value={newBody} onChange={(e) => setNewBody(e.target.value)} required placeholder="Write your story..." style={{ fontFamily: 'var(--font-reading)', fontSize: '1rem' }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                      <button type="button" className="adm-btn" onClick={() => setActiveTab('my-stories')}>Cancel</button>
                      <button type="submit" className="adm-btn primary"><Send size={14} /> Save Story</button>
                    </div>
                  </form>
                </section>
              )}

              {activeTab === 'stories' && (
                <section className="adm-card">
                  <div className="adm-toolbar">
                    <div className="adm-tabs">
                      {(['all', 'published', 'draft'] as const).map((st) => (
                        <button key={st} type="button" className={`adm-tab ${statusFilter === st ? 'is-active' : ''}`} onClick={() => setStatusFilter(st)}>
                          {st === 'all' ? `All (${stories.length})` : st === 'published' ? `Published (${stats.published})` : `Drafts (${stats.drafts})`}
                        </button>
                      ))}
                    </div>
                    <select aria-label="Filter by category" className="adm-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>{cat === 'all' ? 'All Genres' : cat}</option>
                      ))}
                    </select>
                  </div>
                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Story</th>
                          <th>Category</th>
                          <th>Metrics</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStories.map((s, idx) => (
                          <tr key={s.id}>
                            <td>
                              <div className="adm-story-cell">
                                <img src={storyCoverUrl(s.coverImage, idx)} alt={s.title} className="adm-thumb" />
                                <div>
                                  <div style={{ fontWeight: 600 }}>{s.title}</div>
                                  <div style={{ fontSize: '0.76rem', color: '#71717a' }}>/{s.slug} · {s.authorName}</div>
                                </div>
                              </div>
                            </td>
                            <td><span className="adm-badge zinc">{s.category}</span></td>
                            <td style={{ fontSize: '0.8rem', color: '#52525b' }}>{s.views} views · {s.likesCount} likes</td>
                            <td><span className={`adm-badge ${s.status === 'published' ? 'green' : 'amber'}`}>{s.status}</span></td>
                            <td>
                              <div className="adm-row-actions">
                                <button type="button" className="adm-btn sm" onClick={() => openEditStory(s)}><Edit3 size={13} /> Edit</button>
                                <button type="button" className="adm-btn sm" onClick={() => toggleStoryStatus(s)}>{s.status === 'published' ? 'Set Draft' : 'Publish'}</button>
                                {confirmDeleteId === s.id ? (
                                  <button type="button" className="adm-btn sm danger" onClick={() => deleteStory(s.id)}>Confirm</button>
                                ) : (
                                  <button type="button" className="adm-btn sm" aria-label={`Delete ${s.title}`} onClick={() => setConfirmDeleteId(s.id)}><Trash2 size={14} /></button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {activeTab === 'users' && (
                <div style={{ display: 'grid', gap: 16 }}>
                  <section className="adm-card">
                    <div className="adm-card-head">
                      <div>
                        <h2>Users &amp; Role Assignment</h2>
                        <p className="adm-card-sub">Assign Reader, Author, or Admin roles</p>
                      </div>
                    </div>
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr>
                            <th>User</th>
                            <th>Phone</th>
                            <th>Author Request</th>
                            <th>Role</th>
                            <th style={{ textAlign: 'right' }}>Change Role</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredUsers.map((u) => (
                            <tr key={u.id}>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <span className="adm-avatar soft">{initials(u.name)}</span>
                                  <div>
                                    <div style={{ fontWeight: 600 }}>{u.name}</div>
                                    <div style={{ fontSize: '0.78rem', color: '#71717a' }}>{u.email}</div>
                                  </div>
                                </div>
                              </td>
                              <td style={{ color: '#52525b' }}>{u.phone || '—'}</td>
                              <td>
                                {u.authorRequestedAt && u.role === 'reader' ? (
                                  <span className="adm-badge amber">Pending approval</span>
                                ) : (
                                  <span className="adm-badge zinc">None</span>
                                )}
                              </td>
                              <td>
                                <span className={`adm-badge ${u.role === 'admin' ? 'blue' : u.role === 'author' ? 'green' : 'zinc'}`}>
                                  {u.role}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <select aria-label={`Role for ${u.name}`} className="adm-select" value={u.role} onChange={(e) => updateUserRole(u, e.target.value as UserRole)}>
                                  <option value="reader">Reader</option>
                                  <option value="author">Author</option>
                                  <option value="admin">Admin</option>
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="adm-card">
                    <div className="adm-card-head">
                      <div>
                        <h2>RBAC Permission Matrix</h2>
                        <p className="adm-card-sub">Enforced in UI and AWS Amplify AppSync authorization</p>
                      </div>
                      <Shield size={18} />
                    </div>
                    <div className="adm-table-wrap">
                      <table className="adm-table">
                        <thead>
                          <tr>
                            <th>Capability / Module</th>
                            <th>Reader</th>
                            <th>Author</th>
                            <th>Admin</th>
                          </tr>
                        </thead>
                        <tbody>
                          {RBAC_MATRIX.map((row) => (
                            <tr key={row.capability}>
                              <td style={{ fontWeight: 500 }}>{row.capability}</td>
                              <td><span className={`adm-badge ${row.reader ? 'green' : 'zinc'}`}>{row.reader ? 'Allowed' : 'Denied'}</span></td>
                              <td><span className={`adm-badge ${row.author ? 'green' : 'zinc'}`}>{row.author ? 'Allowed' : 'Denied'}</span></td>
                              <td><span className={`adm-badge ${row.admin ? 'blue' : 'zinc'}`}>{row.admin ? 'Allowed' : 'Denied'}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'chat' && (
                <ChatWorkspace currentUserId={activeUserId} currentUserName={activeUserName} currentRole={effectiveRole} />
              )}

              {activeTab === 'messages' && (
                <section className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h2>Contact Inbox</h2>
                      <p className="adm-card-sub">Public contact inquiries</p>
                    </div>
                  </div>
                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Sender</th>
                          <th>Message</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMessages.map((m) => (
                          <tr key={m.id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{m.name}</div>
                              <div style={{ fontSize: '0.76rem', color: '#71717a' }}>{m.email}</div>
                            </td>
                            <td style={{ maxWidth: 420 }}>
                              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.message}</div>
                              {m.adminReply && <div style={{ fontSize: '0.75rem', color: '#047857', marginTop: 2 }}>Reply: {m.adminReply}</div>}
                            </td>
                            <td><span className={`adm-badge ${m.isRead ? 'zinc' : 'amber'}`}>{m.isRead ? 'Read' : 'Unread'}</span></td>
                            <td>
                              <div className="adm-row-actions">
                                <button type="button" className="adm-btn sm" onClick={() => toggleMessageRead(m)}>{m.isRead ? 'Mark Unread' : 'Mark Read'}</button>
                                <button type="button" className="adm-btn sm primary" onClick={() => { setSelectedMessage(m); setReplyText(m.adminReply ?? ''); }}>Inspect / Reply</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {activeTab === 'comments' && (
                <section className="adm-card">
                  <div className="adm-card-head">
                    <div>
                      <h2>Comment Moderation</h2>
                      <p className="adm-card-sub">Hide or remove reader comments</p>
                    </div>
                  </div>
                  <div className="adm-table-wrap">
                    <table className="adm-table">
                      <thead>
                        <tr>
                          <th>Author</th>
                          <th>Story</th>
                          <th>Comment</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {comments.map((c) => (
                          <tr key={c.id}>
                            <td style={{ fontWeight: 600 }}>{c.authorName}</td>
                            <td>{c.storyTitle}</td>
                            <td style={{ maxWidth: 380 }}>{c.body}</td>
                            <td><span className={`adm-badge ${c.status === 'visible' ? 'green' : 'amber'}`}>{c.status}</span></td>
                            <td>
                              <div className="adm-row-actions">
                                <button type="button" className="adm-btn sm" onClick={() => toggleCommentVisibility(c)}>{c.status === 'visible' ? 'Hide' : 'Show'}</button>
                                <button type="button" className="adm-btn sm danger" onClick={() => deleteComment(c.id)}>Delete</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {activeTab === 'profile' && (
                <div className="adm-split-grid">
                  <section className="adm-card" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
                    <div className="adm-card-head" style={{ marginBottom: 0 }}>
                      <div>
                        <h2>My Profile &amp; Security</h2>
                        <p className="adm-card-sub">Active Cognito &amp; RBAC identity</p>
                      </div>
                      <span className={`adm-badge ${effectiveRole === 'admin' ? 'blue' : effectiveRole === 'author' ? 'green' : 'zinc'}`}>
                        {effectiveRole.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gap: 8, fontSize: '0.86rem' }}>
                      <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #e4e4e7' }}>
                        <strong>Display Name:</strong> {activeUserName}
                      </div>
                      <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #e4e4e7' }}>
                        <strong>Email:</strong> {authCtx?.email || 'demo@telugugaystories.in'}
                      </div>
                      <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #e4e4e7' }}>
                        <strong>Active Permissions:</strong> {isAdmin ? 'Full Admin Control' : canPublish ? 'Author (Own Stories + Chat)' : 'Reader (Shelf + Scoped Chat)'}
                      </div>
                    </div>
                    {effectiveRole === 'reader' && (
                      <button
                        type="button"
                        className="adm-btn primary"
                        disabled={authorRequested}
                        onClick={() => {
                          setAuthorRequested(true);
                          showToast('Author access request sent to Admin!');
                        }}
                      >
                        {authorRequested ? 'Author Request Pending Approval' : 'Request Author Access'}
                      </button>
                    )}
                  </section>

                  <section className="adm-card" style={{ display: 'grid', gap: 10 }}>
                    <div className="adm-card-head" style={{ marginBottom: 0 }}>
                      <div>
                        <h2>My RBAC Access Checklist</h2>
                        <p className="adm-card-sub">Live permissions for your current role</p>
                      </div>
                    </div>
                    {RBAC_MATRIX.map((row) => {
                      const ok = effectiveRole === 'admin' ? row.admin : effectiveRole === 'author' ? row.author : row.reader;
                      return (
                        <div key={row.capability} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.83rem', padding: '6px 0', borderBottom: '1px solid #f4f4f5' }}>
                          <span>{row.capability}</span>
                          <span className={`adm-badge ${ok ? 'green' : 'zinc'}`}>{ok ? 'Allowed' : 'Locked'}</span>
                        </div>
                      );
                    })}
                  </section>
                </div>
              )}

              {activeTab === 'platform' && (
                <div className="adm-split-grid">
                  <section className="adm-card" style={{ display: 'grid', gap: 12 }}>
                    <div className="adm-card-head">
                      <div>
                        <h2>AWS Amplify Gen 2 Stack</h2>
                        <p className="adm-card-sub">Zero-cost Basic Plan architecture</p>
                      </div>
                      <span className="adm-badge green">$0/mo Basic Plan</span>
                    </div>
                    <div style={{ display: 'grid', gap: 8, fontSize: '0.86rem' }}>
                      <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #e4e4e7' }}>
                        <strong>Auth:</strong> Amazon Cognito (Groups: admin, author, reader)
                      </div>
                      <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #e4e4e7' }}>
                        <strong>Data:</strong> AppSync + DynamoDB (`Story`, `UserProfile`, `Comment`, `ContactMessage`, `ChatThread`, `ChatMessage`)
                      </div>
                      <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid #e4e4e7' }}>
                        <strong>Storage:</strong> Amazon S3 (`uploads/`)
                      </div>
                    </div>
                  </section>
                  <section className="adm-card" style={{ display: 'grid', gap: 12 }}>
                    <div className="adm-card-head">
                      <div>
                        <h2>MySQL Migration Checklist</h2>
                        <p className="adm-card-sub">Move StackCP stories into Amplify</p>
                      </div>
                      <AlertCircle size={18} />
                    </div>
                    <ol style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 8, fontSize: '0.85rem', color: '#3f3f46' }}>
                      <li>Export `stories` from StackCP phpMyAdmin as JSON into `migration-data/stories.json`.</li>
                      <li>Run `npx ampx sandbox` (or deploy to AWS Amplify Console) to generate `amplify_outputs.json`.</li>
                      <li>Run `npm run migrate` to seed DynamoDB.</li>
                    </ol>
                  </section>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {editingStory && (
        <div className="adm-drawer-backdrop" onClick={() => setEditingStory(null)}>
          <div className="adm-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Quick Edit Story</h2>
                <div style={{ fontSize: '0.8rem', color: '#71717a' }}>/{editingStory.slug}</div>
              </div>
              <button type="button" className="adm-btn sm" aria-label="Close drawer" onClick={() => setEditingStory(null)}>
                <X size={15} />
              </button>
            </div>
            <img src={storyCoverUrl(editingStory.coverImage, 0)} alt={editingStory.title} style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: 10, border: '1px solid #e4e4e7' }} />
            <div style={{ display: 'grid', gap: 6 }}>
              <label htmlFor="edit-story-title" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Title</label>
              <input id="edit-story-title" className="adm-form-input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label htmlFor="edit-story-cat" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Category</label>
              <input id="edit-story-cat" className="adm-form-input" value={editCategory} onChange={(e) => setEditCategory(e.target.value)} />
            </div>
            <div style={{ display: 'grid', gap: 6 }}>
              <label htmlFor="edit-story-status" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Publish Status</label>
              <select id="edit-story-status" className="adm-form-input" value={editStatus} onChange={(e) => setEditStatus(e.target.value as 'published' | 'draft')}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', marginTop: 'auto' }}>
              <Link href={`/story/${editingStory.slug}`} className="adm-btn"><ExternalLink size={14} /> Preview</Link>
              <button type="button" className="adm-btn primary" onClick={saveStoryEdit}><Save size={14} /> Save Changes</button>
            </div>
          </div>
        </div>
      )}

      {selectedMessage && (
        <div className="adm-drawer-backdrop" onClick={() => setSelectedMessage(null)}>
          <div className="adm-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{selectedMessage.name}</h2>
                <div style={{ fontSize: '0.82rem', color: '#71717a' }}>{selectedMessage.email}</div>
              </div>
              <button type="button" className="adm-btn sm" aria-label="Close drawer" onClick={() => setSelectedMessage(null)}>
                <X size={15} />
              </button>
            </div>
            <div style={{ padding: 14, borderRadius: 10, background: '#fafafa', border: '1px solid #e4e4e7', fontSize: '0.9rem', lineHeight: 1.6 }}>
              {selectedMessage.message}
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              <label htmlFor="admin-reply-box" style={{ fontSize: '0.82rem', fontWeight: 600 }}>Admin Note / Reply</label>
              <textarea id="admin-reply-box" rows={4} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a reply..." className="adm-form-input" />
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 'auto' }}>
              <button type="button" className="adm-btn" onClick={() => toggleMessageRead(selectedMessage)}>{selectedMessage.isRead ? 'Mark Unread' : 'Mark Read'}</button>
              <button type="button" className="adm-btn primary" onClick={saveMessageReply}><Send size={14} /> Save Reply</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="adm-toast" role="status">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

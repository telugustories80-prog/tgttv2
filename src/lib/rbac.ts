import { fetchAuthSession, getCurrentUser } from 'aws-amplify/auth';
import { ensureAmplifyConfigured } from './amplify';

export type UserRole = 'reader' | 'author' | 'admin';

export interface AuthContext {
  authenticated: boolean;
  isAmplifyLive: boolean;
  userId: string;
  email: string;
  displayName: string;
  role: UserRole;
  groups: string[];
}

export function canPublishStory(role: UserRole): boolean {
  return role === 'author' || role === 'admin';
}

export function canAccessAdmin(role: UserRole): boolean {
  return role === 'admin';
}

export function canModerateStory(role: UserRole, storyAuthorId: string, currentUserId: string): boolean {
  if (role === 'admin') return true;
  if (role === 'author') return storyAuthorId === currentUserId;
  return false;
}

export async function resolveAuthContext(): Promise<AuthContext> {
  const isAmplifyLive = ensureAmplifyConfigured();
  if (!isAmplifyLive) {
    return {
      authenticated: true,
      isAmplifyLive: false,
      userId: 'demo-admin',
      email: 'admin@telugugaystories.in',
      displayName: 'Demo Workspace',
      role: 'admin',
      groups: ['admin'],
    };
  }

  try {
    const [user, session] = await Promise.all([getCurrentUser(), fetchAuthSession()]);
    const rawGroups = session.tokens?.accessToken?.payload['cognito:groups'];
    const groups = Array.isArray(rawGroups) ? rawGroups.map(String) : [];

    let role: UserRole = 'reader';
    if (groups.includes('admin')) role = 'admin';
    else if (groups.includes('author')) role = 'author';

    const email = user.signInDetails?.loginId ?? user.username;
    return {
      authenticated: true,
      isAmplifyLive: true,
      userId: user.userId,
      email,
      displayName: email.split('@')[0] || 'Member',
      role,
      groups,
    };
  } catch {
    return {
      authenticated: false,
      isAmplifyLive: true,
      userId: '',
      email: '',
      displayName: '',
      role: 'reader',
      groups: [],
    };
  }
}

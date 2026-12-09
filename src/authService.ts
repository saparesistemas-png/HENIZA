// Authentication client: online accounts are authoritative; local session is only a UI cache/offline shell.
import { authHeaders, clearOnlineSession, loginOnline } from './services/onlineSession';

export type UserRole = 'Administrador' | 'Técnico Especialista' | 'Operador de Oficina';
export type UserStatus = 'aprovado' | 'pendente' | 'recusado';

export interface SystemUser {
  id: string;
  name: string;
  email: string;
  workshop?: string;
  role: UserRole;
  status: UserStatus;
  requestedAt: string;
  reviewedAt?: string;
  isAdmin?: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  workshop?: string;
  isAdmin?: boolean;
}

const SESSION_KEY = 'heniza_session_v2';

function saveSession(user: AuthUser | null): void {
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  else localStorage.removeItem(SESSION_KEY);
}

export function getCurrentSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function requestRegistration(data: {
  name: string;
  email: string;
  password: string;
  workshop?: string;
}): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, workshop: data.workshop || '' }),
    });
    const json = await response.json();
    return { success: response.ok && json?.ok === true, message: json?.message || json?.error || 'Não foi possível enviar o cadastro.' };
  } catch {
    return { success: false, message: 'Servidor indisponível. O cadastro não foi salvo; tente novamente quando estiver online.' };
  }
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<{ success: boolean; message: string; user?: AuthUser; online?: boolean }> {
  const online = await loginOnline(email, password);
  if (online.ok && online.user) {
    const sessionUser: AuthUser = {
      id: online.user.id,
      name: online.user.name,
      email: online.user.email,
      role: online.user.role as UserRole,
      workshop: online.user.workshop,
      isAdmin: online.user.isAdmin,
    };
    saveSession(sessionUser);
    return { success: true, message: 'Login online autenticado.', user: sessionUser, online: true };
  }
  return { success: false, message: online.message || 'Não foi possível autenticar.' };
}

export async function getStoredUsers(): Promise<SystemUser[]> {
  const response = await fetch('/api/auth/users', { headers: authHeaders() });
  const json = await response.json();
  if (!response.ok || !json?.ok || !Array.isArray(json.users)) {
    throw new Error(json?.error || 'Não foi possível carregar os usuários.');
  }
  return json.users as SystemUser[];
}

export async function getPendingCount(): Promise<number> {
  try {
    const users = await getStoredUsers();
    return users.filter((user) => user.status === 'pendente').length;
  } catch {
    return 0;
  }
}

export async function setRequestStatus(
  userId: string,
  newStatus: 'aprovado' | 'recusado',
  role?: UserRole
): Promise<{ success: boolean; message?: string }> {
  try {
    const response = await fetch('/api/auth/users', {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ id: userId, status: newStatus, role }),
    });
    const json = await response.json();
    return { success: response.ok && json?.ok === true, message: json?.error };
  } catch {
    return { success: false, message: 'Servidor indisponível.' };
  }
}

export async function deleteUserRequest(userId: string): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/users', {
      method: 'DELETE',
      headers: authHeaders(),
      body: JSON.stringify({ id: userId }),
    });
    const json = await response.json();
    return response.ok && json?.ok === true;
  } catch {
    return false;
  }
}

export function logout(): void {
  saveSession(null);
  clearOnlineSession();
}

export function clearAuthSession(): void {
  logout();
}

export async function migrateFromLegacyIfNeeded(): Promise<void> {
  // Legacy local users are deliberately not migrated: their credentials were stored client-side.
}

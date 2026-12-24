import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import type { AdminUser } from '../shared/types.ts';
import { loadStore, saveStore } from './store.ts';

interface ActiveSession {
  token: string;
  user: AdminUser;
  expiresAt: number;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const sessions = new Map<string, ActiveSession>();

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 8;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

export function getAuthStatus(): {
  needsSetup: boolean;
  envPasscodeActive: boolean;
} {
  const envPasscode = getEnvPasscode();
  const store = loadStore();
  if (envPasscode.length > 0) {
    return { needsSetup: false, envPasscodeActive: true };
  }
  return {
    needsSetup: store.adminCredential === null,
    envPasscodeActive: false,
  };
}

function hashPassword(password: string, saltHex?: string): {
  salt: string;
  hash: string;
} {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifySecretConstantTime(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSession(user: AdminUser): string {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(token, {
    token,
    user,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [token, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      sessions.delete(token);
    }
  }
}

export function revokeSession(token: string): void {
  sessions.delete(token);
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function verifyRequestSession(req: Request): AdminUser | null {
  pruneExpiredSessions();
  const token = extractBearerToken(req);
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session.user;
}

export function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function clearLoginRateLimit(ip: string): void {
  loginAttempts.delete(ip);
}

export function setupInitialAdmin(
  email: string,
  name: string,
  password: string
): { user: AdminUser; token: string } | { error: string; status: number } {
  const envPasscode = getEnvPasscode();
  if (envPasscode.length > 0) {
    return {
      error: 'A senha administrativa já está configurada pelo servidor.',
      status: 409,
    };
  }

  const store = loadStore();
  if (store.adminCredential !== null) {
    return {
      error: 'A conta administrativa inicial já foi configurada.',
      status: 409,
    };
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim() || 'Glaucia Freitas';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { error: 'Informe um e-mail válido.', status: 400 };
  }
  if (password.length < 8) {
    return {
      error: 'A senha precisa ter pelo menos 8 caracteres.',
      status: 400,
    };
  }

  const { salt, hash } = hashPassword(password);
  const id = `admin-${crypto.randomUUID()}`;
  store.adminCredential = {
    id,
    email: cleanEmail,
    name: cleanName,
    salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
  };
  saveStore(store);

  const user: AdminUser = {
    id,
    email: cleanEmail,
    name: cleanName,
    role: 'admin',
  };
  const token = createSession(user);
  return { user, token };
}

export function authenticateAdmin(
  email: string,
  password: string
): { user: AdminUser; token: string } | { error: string; status: number } {
  const envPasscode = getEnvPasscode();
  const cleanEmail = (email || '').trim().toLowerCase();

  // Configured ADMIN_PASSCODE always takes precedence over claimed fallback hash
  if (envPasscode.length > 0) {
    if (!verifySecretConstantTime(password || '', envPasscode)) {
      return { error: 'Credenciais inválidas.', status: 401 };
    }
    const user: AdminUser = {
      id: 'admin-env',
      email: cleanEmail || 'admin@glauciafreitas.vercel.app',
      name: 'Glaucia Freitas',
      role: 'admin',
    };
    const token = createSession(user);
    return { user, token };
  }

  const store = loadStore();
  if (!store.adminCredential) {
    return {
      error: 'Configure o acesso administrativo inicial antes de entrar.',
      status: 400,
    };
  }

  const cred = store.adminCredential;
  const emailMatches = cleanEmail === cred.email.toLowerCase();
  const { hash } = hashPassword(password || '', cred.salt);
  const passMatches = verifySecretConstantTime(hash, cred.passwordHash);

  if (!emailMatches || !passMatches) {
    return { error: 'E-mail ou senha incorretos.', status: 401 };
  }

  const user: AdminUser = {
    id: cred.id,
    email: cred.email,
    name: cred.name,
    role: 'admin',
  };
  const token = createSession(user);
  return { user, token };
}

export interface AuthedRequest extends Request {
  adminUser?: AdminUser;
}

export function requireAdmin(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  const user = verifyRequestSession(req);
  if (!user) {
    res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login novamente.' });
    return;
  }
  req.adminUser = user;
  next();
}

export { extractBearerToken };

import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { headers } from 'next/headers';

function stripPort(raw: string): string {
  if (raw.startsWith('[')) {
    const end = raw.indexOf(']');
    return end === -1 ? raw : raw.slice(1, end);
  }
  const colon = raw.indexOf(':');
  // IPv4 with port (`1.2.3.4:5678`) has one colon; bare IPv6 has two or more.
  return colon > 0 && raw.indexOf(':', colon + 1) === -1 ? raw.slice(0, colon) : raw;
}

function extractRightmostIp(raw: string | null): string | null {
  if (!raw) return null;
  const parts = raw.split(',');
  for (let i = parts.length - 1; i >= 0; i--) {
    const candidate = stripPort(parts[i]!.trim());
    if (candidate && isIP(candidate) !== 0) return candidate;
  }
  return null;
}

function isLoopbackHost(host: string | null): boolean {
  if (!host) return false;
  const name = stripPort(host.trim().toLowerCase());
  return name === 'localhost' || name === '127.0.0.1' || name === '::1';
}

/**
 * The address the rate limiters count against.
 * On Firebase App Hosting / Cloud Run, Google's proxy appends the real client IP at the end of
 * `x-forwarded-for`, so reading from the right prevents client header spoofing. Headerless local
 * dev / loopback requests get a per-call token so unrelated local tests never share one lockout.
 */
export async function clientAddress(): Promise<string> {
  const h = await headers();
  const ip =
    extractRightmostIp(h.get('x-forwarded-for')) ??
    extractRightmostIp(h.get('x-client-ip')) ??
    extractRightmostIp(h.get('x-real-ip'));
  if (ip) return ip;

  if (!process.env.FIREBASE_CONFIG && (process.env.NODE_ENV !== 'production' || isLoopbackHost(h.get('host')))) {
    return `local:${randomUUID()}`;
  }

  const fingerprint = createHash('sha256')
    .update(`${h.get('user-agent') ?? ''}|${h.get('accept-language') ?? ''}`)
    .digest('hex')
    .slice(0, 16);
  return `anon:${fingerprint}`;
}

/**
 * Zod is not a dependency of the web app, so recognise its error by shape. Services throw one when
 * browser input does not parse; its issues say which input to blame.
 */
export function issuesOf(error: unknown): { path: PropertyKey[] }[] | null {
  if (error instanceof Error && 'issues' in error && Array.isArray(error.issues)) {
    return error.issues as { path: PropertyKey[] }[];
  }
  return null;
}

import 'server-only';
import { headers } from 'next/headers';

/** The address the rate limiters count against. */
export async function clientAddress(): Promise<string> {
  // The first entry is the client as far as the first proxy could tell. A client can prepend its own
  // entries, so on a host that appends the real address, read that one instead.
  const forwarded = (await headers()).get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || 'unknown';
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

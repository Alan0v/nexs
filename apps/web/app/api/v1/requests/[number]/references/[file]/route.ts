import type { NextRequest } from 'next/server';
import { customRequests } from '@/lib/server/shop';

type Context = { params: Promise<{ number: string; file: string }> };

/** The key shape `addReference` produces; anything else cannot be a stored photo. */
const FILE_NAME = /^[\w-]+\.(jpg|png|webp)$/;

const notFound = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } });

/**
 * A reference photo, for whoever holds the request's tracking token. A wrong token, an unknown
 * number and an unknown file all answer the same 404, so none of them can be probed.
 */
export async function GET(request: NextRequest, { params }: Context) {
  const { number, file } = await params;
  if (!FILE_NAME.test(file)) return notFound();

  const token = request.nextUrl.searchParams.get('t') ?? '';
  const found = await customRequests.reference(number, token, `references/${file}`);
  if (!found) return notFound();

  return new Response(new Blob([found.bytes as BlobPart], { type: found.contentType }), {
    headers: {
      'Content-Type': found.contentType,
      'Content-Length': String(found.bytes.byteLength),
      'Cache-Control': 'private, no-store',
      // The bytes are an upload: never let a browser guess a different type for them.
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
      'Referrer-Policy': 'no-referrer',
    },
  });
}

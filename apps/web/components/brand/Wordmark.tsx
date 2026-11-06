import { cn } from '@/lib/cn';

/** The name as it appears in the logo: always capitals, whatever the page's language. */
export const WORDMARK = 'NEXŞ';

export function Wordmark({ className }: { className?: string }) {
  return <span className={cn('wordmark', className)}>{WORDMARK}</span>;
}

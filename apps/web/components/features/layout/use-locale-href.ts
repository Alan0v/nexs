import { useSearchParams } from 'next/navigation';
import { usePathname } from '@/i18n/navigation';

/** The current page (path and query) as a link target, for switching language in place. */
export function useLocaleHref() {
  const pathname = usePathname();
  const query = Object.fromEntries(useSearchParams().entries());
  return { pathname, query };
}

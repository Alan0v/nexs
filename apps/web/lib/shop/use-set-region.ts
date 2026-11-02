import { useCallback, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { regionIdSchema } from '@nexs/config';
import { useShop } from '@/components/features/shop/ShopProvider';
import { setRegionAction } from '@/lib/server/region-actions';

/** Changes the delivery region: the server stores it, then the route re-renders in the new currency. */
export function useSetRegion() {
  const { regionId } = useShop();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const setRegion = useCallback(
    (next: string) => {
      const parsed = regionIdSchema.safeParse(next);
      if (!parsed.success || parsed.data === regionId) return;
      startTransition(async () => {
        if (await setRegionAction(parsed.data)) router.refresh();
      });
    },
    [regionId, router],
  );

  return { regionId, setRegion, pending };
}

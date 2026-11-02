import { useTranslations } from 'next-intl';
import type { ProductBadge } from '@nexs/core';
import { cn } from '@/lib/cn';

const labelKey = { new: 'badgeNew', made_to_order: 'badgeMadeToOrder', one_of_a_kind: 'badgeOneOfAKind' } as const;

const tone: Record<ProductBadge, string> = {
  new: 'bg-gold',
  made_to_order: 'bg-snow',
  one_of_a_kind: 'bg-coal text-snow',
};

export function ProductBadges({ badges, className }: { badges: readonly ProductBadge[]; className?: string }) {
  const t = useTranslations('product');
  if (badges.length === 0) return null;
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {badges.map((badge) => (
        <span key={badge} className={cn('rounded-full px-2.5 py-[5px] text-[.72rem] font-bold text-coal', tone[badge])}>
          {t(labelKey[badge])}
        </span>
      ))}
    </div>
  );
}

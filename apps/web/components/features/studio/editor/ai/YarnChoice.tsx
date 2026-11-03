'use client';

import { useTranslations } from 'next-intl';
import { useShop } from '@/components/features/shop/ShopProvider';
import { useShopText } from '@/lib/shop/use-shop-text';
import { chipClass } from './chip';

type Props = { selected: readonly string[]; onChange: (ids: string[]) => void };

/** Optional yarns for the designer to use. Nothing chosen means it may pick any of the shop's yarns. */
export function YarnChoice({ selected, onChange }: Props) {
  const t = useTranslations('aiPattern');
  const { yarns } = useShop();
  const { text } = useShopText();

  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);

  return (
    <div role="group" aria-labelledby="ai-yarns-label" aria-describedby="ai-yarns-hint" className="grid gap-2">
      <p id="ai-yarns-label" className="text-[.85rem] font-bold">
        {t('yarnsLabel')}
      </p>
      <div className="flex flex-wrap gap-2">
        {yarns.map((yarn) => (
          <button key={yarn.id} type="button" aria-pressed={selected.includes(yarn.id)} data-testid={`ai-yarn-${yarn.id}`} onClick={() => toggle(yarn.id)} className={chipClass}>
            <span aria-hidden="true" className="size-4 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/.25)]" style={{ backgroundColor: yarn.hex }} />
            {text(yarn.name)}
          </button>
        ))}
      </div>
      <p id="ai-yarns-hint" className="text-[.85rem] text-muted">
        {t('yarnsHint')}
      </p>
    </div>
  );
}

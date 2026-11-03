'use client';

import { useTranslations } from 'next-intl';
import { SIZE_NAMES, type SizeName } from '@/lib/studio/measurements';

const chip =
  'min-w-12 rounded-full border-[1.5px] border-dashed border-coal/35 bg-transparent px-3 py-[9px] text-[.9rem] font-semibold aria-pressed:border-solid aria-pressed:border-coal aria-pressed:bg-coal aria-pressed:text-snow hover:border-solid hover:border-coal/60';

/** XS to XL. Choosing one fills the fields; it stays marked only while the numbers still match it. */
export function SizeChips({ value, onPick }: { value: SizeName | null; onPick: (size: SizeName) => void }) {
  const t = useTranslations('measure');
  return (
    <div className="grid gap-2">
      <div>
        <p className="font-semibold" id="size-legend">
          {t('sizes')}
        </p>
        <p className="text-[.9rem] text-muted">{t('sizesHint')}</p>
      </div>
      <div role="group" aria-labelledby="size-legend" className="flex flex-wrap gap-2">
        {SIZE_NAMES.map((size) => (
          <button key={size} type="button" aria-pressed={size === value} onClick={() => onPick(size)} data-testid={`size-${size}`} className={chip}>
            {size}
          </button>
        ))}
      </div>
    </div>
  );
}

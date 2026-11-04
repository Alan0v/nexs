import { getTranslations } from 'next-intl/server';
import { Spot, type SpotName } from '@/components/brand/Spot';

const ITEMS = [
  ['handmade', 'process-hook'],
  ['measured', 'process-measure'],
  ['payment', 'usp-payment'],
  ['delivery', 'usp-delivery'],
] as const satisfies readonly (readonly [string, SpotName])[];

/** Four promises in a row under the page content. */
export async function UspStrip() {
  const t = await getTranslations('usp');
  const item = 'flex items-center gap-3 text-[.95rem] font-semibold';
  return (
    <section className="border-y border-dashed border-line">
      <div className="wrap grid grid-cols-4 gap-4 py-[26px] max-[1080px]:grid-cols-2 max-[640px]:grid-cols-1">
        {ITEMS.map(([key, spot]) => (
          <div key={key} className={`group ${item}`}>
            <Spot name={spot} className="size-14 flex-none" />
            <span>{t(key)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

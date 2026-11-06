import { getTranslations } from 'next-intl/server';
import { Knot } from '@/components/brand/Knot';

const REPEATS = 4;

/** A slow band of the shop's promises. Decorative: the same words are in the strip lower down. */
export async function Ticker() {
  const t = await getTranslations('usp');
  const words = [t('handmade'), t('measured'), t('delivery')];
  const run = Array.from({ length: REPEATS }, (_, i) => words.map((word) => `${i}-${word}`)).flat();
  return (
    <div aria-hidden="true" dir="ltr" className="overflow-hidden border-y-[1.5px] border-dashed border-coal/25 bg-rose py-3.5 text-coal">
      <div className="nx-ticker flex w-max">
        {[0, 1].map((half) => (
          <div key={half} className="flex flex-none items-center">
            {run.map((key) => (
              <span key={key} className="inline-flex items-center gap-5 ps-5 text-[1.05rem] font-semibold whitespace-nowrap">
                <span>{key.slice(key.indexOf('-') + 1)}</span>
                <Knot className="size-[18px]" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

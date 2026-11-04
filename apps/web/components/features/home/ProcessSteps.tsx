import { getTranslations } from 'next-intl/server';
import { PaperCard, type PaperTone } from '@/components/brand/PaperCard';
import { Spot, type SpotName } from '@/components/brand/Spot';
import { ProcessMotion } from './ProcessMotion';

const STEPS = [
  { title: 'step1', meta: 'meta1', spot: 'process-measure', tone: 'midnight' },
  { title: 'step2', meta: 'meta2', spot: 'process-yarn', tone: 'coal' },
  { title: 'step3', meta: 'meta3', spot: 'process-hook', tone: 'snow' },
] as const satisfies readonly { title: string; meta: string; spot: SpotName; tone: PaperTone }[];

/** Three steps of a custom order, joined by a thread that is drawn as the section scrolls. */
export async function ProcessSteps() {
  const t = await getTranslations('process');
  return (
    <section id="process" className="relative scroll-mt-[68px] py-[clamp(48px,7vw,96px)]">
      <div className="wrap">
        <div className="mb-7">
          <h2 className="text-[clamp(2rem,4vw,3.2rem)] leading-none">{t('title')}</h2>
        </div>
        <ProcessMotion>
          {STEPS.map((step, i) => (
            <div
              key={step.title}
              data-step
              className="relative grid content-between gap-3.5 rounded-[20px] border border-line bg-bg p-6"
            >
              <PaperCard tone={step.tone} className="aspect-[4/3] w-full">
                <Spot name={step.spot} live className="w-[55%]" />
              </PaperCard>
              <span className="font-latin text-[4.2rem] leading-[.8] font-bold tracking-[-0.05em] text-accent">{i + 1}</span>
              <div>
                <h3 className="text-[1.35rem]">{t(step.title)}</h3>
                <p className="label-mono mt-2 text-muted">{t(step.meta)}</p>
              </div>
            </div>
          ))}
        </ProcessMotion>
      </div>
    </section>
  );
}

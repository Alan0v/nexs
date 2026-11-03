'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { TEMPLATE_IDS, type TemplateId } from '@nexs/stitch';
import { GarmentArt } from '@/components/brand/GarmentArt';
import { LoopVideo } from '@/components/brand/LoopVideo';
import { ProductArt } from '@/components/features/shop/ProductArt';
import { useShop } from '@/components/features/shop/ShopProvider';
import { cn } from '@/lib/cn';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useStudioStore, type Start } from '@/lib/stores/studio-store';
import { baseYarnOf, TEMPLATE_ART, TEMPLATE_YARN, templateForProduct } from '@/lib/studio/templates';
import { ConfirmDialog } from './ConfirmDialog';

const card =
  'group grid content-start gap-3 rounded-3xl border-[1.5px] border-dashed border-coal/35 bg-transparent p-3 text-start transition-colors hover:border-solid hover:border-coal aria-pressed:border-solid aria-pressed:border-coal';
const frame = 'grid aspect-[4/3] place-items-center overflow-hidden rounded-[18px] transition-colors duration-500 ease-expo';

/** Choose what to design: a blank garment, or a piece from the shop to change. */
export function StartStep() {
  const t = useTranslations('studioFlow');
  const templates = useTranslations('templates');
  const { products, yarns, yarnById } = useShop();
  const { text } = useShopText();
  const begin = useStudioStore((s) => s.begin);
  const setStep = useStudioStore((s) => s.setStep);
  const hasDesign = useStudioStore((s) => s.design !== null);
  const templateId = useStudioStore((s) => s.templateId);
  const productId = useStudioStore((s) => s.productId);
  const [pending, setPending] = useState<Start | null>(null);

  // A blank garment starts in snow so every other yarn shows against it.
  const blankYarn = yarnById.has('snow') ? 'snow' : (yarns[0]?.id ?? 'snow');

  const choose = (start: Start) => {
    const same = start.templateId === templateId && start.productId === productId;
    if (same) setStep(hasDesign ? 'design' : 'measurements');
    else if (hasDesign) setPending(start);
    else begin(start);
  };

  return (
    <div className="grid gap-[clamp(32px,5vw,56px)]">
      <div className="relative aspect-[4/1] overflow-hidden rounded-[20px] bg-[#141414] max-[640px]:aspect-video">
        {/* The sides fade out so the clip's own lighter background melts into the band. */}
        <LoopVideo
          src="/video/studio-loop.webm"
          poster="/video/studio-loop.webp"
          className="absolute inset-y-0 start-1/2 aspect-video h-full max-w-none -translate-x-1/2 object-cover rtl:translate-x-1/2 [mask-image:linear-gradient(90deg,transparent,#000_16%,#000_84%,transparent)]"
        />
      </div>
      <section aria-labelledby="blank-title" className="grid gap-4">
        <div>
          <h2 id="blank-title" className="text-2xl">
            {t('start.blankTitle')}
          </h2>
          <p className="mt-1 text-muted">{t('start.blankBody')}</p>
        </div>
        <ul className="grid grid-cols-3 gap-3.5 max-[900px]:grid-cols-2 max-[480px]:grid-cols-1">
          {TEMPLATE_IDS.map((id: TemplateId) => {
            const hex = yarnById.get(TEMPLATE_YARN[id])?.hex ?? '#f43f5e';
            const art = TEMPLATE_ART[id];
            const selected = id === templateId && productId === null;
            return (
              <li key={id}>
                <button
                  type="button"
                  className={cn(card, 'w-full')}
                  aria-pressed={selected}
                  data-testid={`template-${id}`}
                  onClick={() => choose({ templateId: id, productId: null, baseYarn: blankYarn })}
                >
                  <span className={frame} style={{ backgroundColor: tint(hex, 18) }}>
                    <GarmentArt shape={art.shape} motif={art.motif} color={hex} className="h-[88%] w-auto transition-transform duration-500 ease-expo group-hover:scale-105" />
                  </span>
                  <span className="grid gap-0.5 px-1 pb-1">
                    <span className="font-heading text-[1.25rem] font-semibold">{templates(`${id}.name`)}</span>
                    <span className="text-[.9rem] text-muted">{templates(`${id}.blurb`)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {products.length > 0 && (
        <section aria-labelledby="piece-title" className="grid gap-4">
          <div>
            <h2 id="piece-title" className="text-2xl">
              {t('start.pieceTitle')}
            </h2>
            <p className="mt-1 text-muted">{t('start.pieceBody')}</p>
          </div>
          <ul className="grid grid-cols-4 gap-3.5 max-[1080px]:grid-cols-3 max-[720px]:grid-cols-2">
            {products.map((product) => {
              const hex = yarnById.get(baseYarnOf(product))?.hex;
              return (
                <li key={product.id}>
                  <button
                    type="button"
                    className={cn(card, 'w-full')}
                    aria-pressed={product.id === productId}
                    data-testid={`piece-${product.slug}`}
                    onClick={() => choose({ templateId: templateForProduct(product), productId: product.id, baseYarn: baseYarnOf(product) })}
                  >
                    <span className={frame} style={{ backgroundColor: hex ? tint(hex, 18) : undefined }}>
                      <ProductArt product={product} className="w-[66%]" />
                    </span>
                    <span className="px-1 pb-1 font-latin font-semibold">{text(product.data.name)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={t('start.replaceTitle')}
        body={t('start.replaceBody')}
        confirmLabel={t('start.replaceConfirm')}
        cancelLabel={t('keepWorking')}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) begin(pending);
          setPending(null);
        }}
      />
    </div>
  );
}

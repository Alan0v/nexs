'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getRegion, MAKE_DAYS, type LocaleCode } from '@nexs/config';
import { Spot } from '@/components/brand/Spot';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ChevronIcon, CloseIcon, HeartIcon } from '@/components/ui/icons';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { useAddToBag } from '@/components/features/cart/use-add-to-bag';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { formatCount } from '@/lib/format';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useRecentStore } from '@/lib/stores/recent-store';
import { useUiStore } from '@/lib/stores/ui-store';
import { useWishStore } from '@/lib/stores/wish-store';
import { PieceRow } from './PieceRow';
import { ProductGallery } from './ProductGallery';
import { useShop } from './ShopProvider';
import { useSelection, VariantPicker } from './VariantPicker';

const quiet = 'inline-flex items-center gap-1.5 border-0 bg-transparent p-0 text-[.9rem] font-semibold underline-offset-4 hover:underline';

function Fold({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details name="product-facts" open={open} className="group/fold border-b border-dashed border-coal/30">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronIcon className="size-4 flex-none transition-transform duration-300 group-open/fold:rotate-180" />
      </summary>
      <div className="pb-5 text-muted">{children}</div>
    </details>
  );
}

/** A phone keeps the price and the button in reach once the main button has scrolled away. */
function StickyBuyBar({ watch, price, onAdd, label }: { watch: React.RefObject<HTMLElement | null>; price: string; onAdd: () => void; label: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = watch.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setShown(!entry!.isIntersecting && entry!.boundingClientRect.top < 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, [watch]);

  return (
    <div
      data-testid="sticky-buy"
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-line bg-bg/95 px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] backdrop-blur-md transition-[translate,visibility] duration-500 ease-expo min-[901px]:hidden',
        !shown && 'invisible translate-y-full',
      )}
    >
      <span className="font-bold tabular-nums [unicode-bidi:plaintext]">{price}</span>
      <Button variant="primary" onClick={onAdd}>
        {label}
      </Button>
    </div>
  );
}

/** The product page body: gallery, purchase panel, facts, then other pieces to look at. */
export function ProductDetail({ productId, sizeGuide }: { productId: string; sizeGuide: ReactNode }) {
  const t = useTranslations('product');
  const footer = useTranslations('footer');
  const common = useTranslations('common');
  const regionName = useTranslations('regions');
  const cart = useTranslations('cart');
  const locale = useLocale() as LocaleCode;
  const { products, productById, yarnById, regionId } = useShop();
  const { text, price } = useShopText();
  const addToBag = useAddToBag();
  // The page has already returned notFound() for slugs outside the catalogue.
  const product = productById.get(productId)!;
  const { selection, setColorwayId, setSize } = useSelection(product);
  const hex = yarnById.get(product.data.colorways.find((c) => c.id === selection.colorwayId)?.yarnId ?? '')?.hex;
  const saved = useWishStore((s) => s.ids.includes(product.id));
  const toggleWish = useWishStore((s) => s.toggle);
  const showToast = useUiStore((s) => s.showToast);
  const recentIds = useRecentStore((s) => s.ids);
  const remember = useRecentStore((s) => s.remember);
  const [guideOpen, setGuideOpen] = useState(false);
  const buy = useRef<HTMLDivElement>(null);
  const days = getRegion(regionId).deliveryDays;

  // This effect runs before ShopProvider's, so the saved list has to be read first or it would be overwritten.
  useEffect(() => {
    void useRecentStore.persist.rehydrate();
    remember(product.id);
  }, [product.id, remember]);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: text(product.data.name), url });
      else {
        await navigator.clipboard.writeText(url);
        showToast(t('linkCopied'));
      }
    } catch {
      // The shopper closed the share sheet, or the browser refused the clipboard.
    }
  };

  const others = products.filter((p) => p.id !== product.id);
  const related = [...others.filter((p) => p.data.categoryId !== product.data.categoryId), ...others.filter((p) => p.data.categoryId === product.data.categoryId)].slice(0, 4);
  const recent = recentIds.filter((id) => id !== product.id).flatMap((id) => productById.get(id) ?? []).slice(0, 4);

  return (
    <>
      <div className="wrap grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start gap-[clamp(24px,5vw,72px)] pt-[clamp(16px,3vw,32px)] pb-[clamp(40px,6vw,80px)] max-[900px]:grid-cols-1">
        <ProductGallery key={selection.colorwayId} product={product} colorwayId={selection.colorwayId} paper={hex ? tint(hex, 18) : undefined} />
        <div className="grid min-w-0 content-start gap-[22px]">
          <div>
            <h1 className="font-latin text-[clamp(2.2rem,4.4vw,3.6rem)] leading-none tracking-[-0.03em]">{text(product.data.name)}</h1>
            <p className="label-mono mt-3 text-muted">
              {t('material')} · {text(product.data.material)}
            </p>
          </div>
          <span className="text-2xl font-bold tabular-nums [unicode-bidi:plaintext]" data-testid="product-price">
            {price(product)}
          </span>
          <p className="max-w-[52ch] text-muted">{text(product.data.description)}</p>
          <VariantPicker product={product} selection={selection} onColorway={setColorwayId} onSize={setSize} />
          <button type="button" onClick={() => setGuideOpen(true)} className={`${quiet} -mt-2 justify-self-start underline`} data-testid="size-guide-open">
            {footer('sizing')}
          </button>
          <div ref={buy} className="grid gap-3">
            <Button variant="primary" wide onClick={(e) => addToBag(product, selection, e.currentTarget)}>
              {t('addToBag')}
            </Button>
            <ButtonLink variant="stitch" wide href={{ pathname: '/studio', query: { from: product.slug } }}>
              {t('customise')}
            </ButtonLink>
          </div>
          <div className="flex flex-wrap gap-5">
            <button type="button" aria-pressed={saved} onClick={() => toggleWish(product.id)} className={cn(quiet, 'aria-pressed:[&_svg]:fill-accent aria-pressed:[&_svg]:stroke-accent')} data-testid="save-piece">
              <HeartIcon className="size-5" />
              {saved ? t('saved') : t('save')}
            </button>
            <button type="button" onClick={share} className={quiet} data-testid="share-piece">
              {t('share')}
            </button>
          </div>
          <ul className="grid gap-3 rounded-[18px] border-[1.5px] border-dashed border-coal/30 p-4" data-testid="lead-time">
            <li className="flex items-center gap-3">
              <Spot name="process-hook" className="size-10 flex-none" />
              <span>{t('lead', { min: formatCount(MAKE_DAYS.min, locale), max: formatCount(MAKE_DAYS.max, locale) })}</span>
            </li>
            <li className="flex items-center gap-3">
              <Spot name="usp-delivery" className="size-10 flex-none" />
              <span>{t('deliveryTo', { min: formatCount(days.min, locale), max: formatCount(days.max, locale), region: regionName(regionId) })}</span>
            </li>
          </ul>
          <div className="border-t border-dashed border-coal/30">
            <Fold title={t('details')} open>
              {t('detailsBody')}
            </Fold>
            <Fold title={t('sizeFit')}>{t('sizeBody', { custom: t('customSize') })}</Fold>
            <Fold title={t('careTitle')}>{t('careBody')}</Fold>
            <Fold title={t('deliveryTitle')}>
              <p>{cart('note')}</p>
              <Link href="/delivery" className="mt-2 inline-block font-semibold text-fg">
                {footer('shipping')}
              </Link>
            </Fold>
          </div>
        </div>
      </div>
      <PieceRow title={t('related')} pieces={related} testId="related" />
      <PieceRow title={t('recent')} pieces={recent} testId="recent" />
      <StickyBuyBar watch={buy} price={price(product)} label={t('addToBag')} onAdd={() => addToBag(product, selection)} />
      <Dialog open={guideOpen} onClose={() => setGuideOpen(false)} aria-labelledby="size-guide-title" className="max-w-[min(760px,calc(100vw-32px))]">
        <div className="grid gap-4 p-[clamp(20px,4vw,34px)]">
          <div className="flex items-center justify-between gap-4">
            <h2 id="size-guide-title" className="text-[1.8rem] leading-none">
              {footer('sizing')}
            </h2>
            <IconButton label={common('close')} onClick={() => setGuideOpen(false)}>
              <CloseIcon />
            </IconButton>
          </div>
          {sizeGuide}
        </div>
      </Dialog>
    </>
  );
}

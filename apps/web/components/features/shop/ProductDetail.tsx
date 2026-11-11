'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { getPaymentMethodsForRegion, getRegion, MAKE_DAYS, type LocaleCode, type PaymentMethodId } from '@nexs/config';
import { Button } from '@/components/ui/Button';
import { ArrowIcon, ChevronIcon, CloseIcon, HeartIcon } from '@/components/ui/icons';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { useAddToBag } from '@/components/features/cart/use-add-to-bag';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { formatCount, formatDayRange } from '@/lib/format';
import { gsap } from '@/lib/motion/gsap';
import { onIntroSettled } from '@/lib/motion/intro-bus';
import { useMotion } from '@/lib/motion/use-motion';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useRecentStore } from '@/lib/stores/recent-store';
import { useUiStore } from '@/lib/stores/ui-store';
import { useWishStore } from '@/lib/stores/wish-store';
import { PieceRow } from './PieceRow';
import { ProductMedia } from './ProductMedia';
import { useSizeLabel } from './use-size-label';
import { useShop } from './ShopProvider';
import { useSelection, VariantPicker } from './VariantPicker';

const quiet =
  'inline-flex items-center gap-1.5 border-0 bg-transparent p-0 text-[.9rem] font-semibold underline-offset-4 hover:underline';

const PAY_LABEL: Record<PaymentMethodId, 'payCod' | 'payCard' | 'payWhatsapp'> = {
  cash_on_delivery: 'payCod',
  card: 'payCard',
  whatsapp: 'payWhatsapp',
};

function Fold({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details
      name="product-facts"
      open={open}
      className="group/fold border-b border-dashed border-coal/30"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-4 font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronIcon className="size-4 flex-none transition-transform duration-300 group-open/fold:rotate-180" />
      </summary>
      <div className="pb-5 text-muted">{children}</div>
    </details>
  );
}

/** A phone keeps the price and the button in reach once the main button has scrolled away. */
function StickyBuyBar({
  watch,
  price,
  onAdd,
  label,
}: {
  watch: React.RefObject<HTMLElement | null>;
  price: string;
  onAdd: () => void;
  label: string;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = watch.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setShown(!entry!.isIntersecting && entry!.boundingClientRect.top < 0),
    );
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

const noSubscribe = () => () => {};

/**
 * Today plus the making time plus the region's delivery time, as a date range. Today is known only
 * in the browser: the server renders without dates, and the browser adds them after hydrating.
 */
function useArrival(days: { min: number; max: number }) {
  const today = useSyncExternalStore(
    noSubscribe,
    () => new Date().toDateString(),
    () => null,
  );
  if (!today) return null;
  const at = (add: number) => {
    const date = new Date(today);
    date.setDate(date.getDate() + add);
    return date;
  };
  return { from: at(MAKE_DAYS.min + days.min), to: at(MAKE_DAYS.max + days.max) };
}

/** One step of the piece's way to the shopper: a numbered stop, what happens, and when. */
function Step({ n, title, detail }: { n: number; title: string; detail?: string }) {
  return (
    <li data-step className="relative grid content-start gap-1 ps-9">
      <span
        data-step-dot
        className="absolute start-0 top-0 z-[1] grid size-6 place-items-center rounded-full bg-coal font-mono text-[.72rem] font-semibold text-snow"
      >
        {n}
      </span>
      <span className="font-semibold leading-tight">{title}</span>
      {detail ? <span className="text-[.88rem] text-muted">{detail}</span> : null}
    </li>
  );
}

/** The product page body: gallery, purchase panel, facts, then other pieces to look at. */
export function ProductDetail({
  productId,
  sizeGuide,
}: {
  productId: string;
  sizeGuide: ReactNode;
}) {
  const t = useTranslations('product');
  const footer = useTranslations('footer');
  const common = useTranslations('common');
  const regionName = useTranslations('regions');
  const cart = useTranslations('cart');
  const sizeLabel = useSizeLabel();
  const locale = useLocale() as LocaleCode;
  const { products, productById, yarnById, regionId } = useShop();
  const { text, price } = useShopText();
  const addToBag = useAddToBag();
  // The page has already returned notFound() for slugs outside the catalogue.
  const product = productById.get(productId)!;
  const { selection, setColorwayId, setSize } = useSelection(product);
  const hex = yarnById.get(
    product.data.colorways.find((c) => c.id === selection.colorwayId)?.yarnId ?? '',
  )?.hex;
  const saved = useWishStore((s) => s.ids.includes(product.id));
  const toggleWish = useWishStore((s) => s.toggle);
  const showToast = useUiStore((s) => s.showToast);
  const recentIds = useRecentStore((s) => s.ids);
  const remember = useRecentStore((s) => s.remember);
  const [guideOpen, setGuideOpen] = useState(false);
  const [missingSize, setMissingSize] = useState(0);
  const buy = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [firstColourway] = useState(selection.colorwayId);

  // The page arrives the way the rest of the site does: the picture opens out of its mask, the
  // words rise in order, and the way to the door draws itself when it scrolls into view.
  useMotion(
    () => {
      const el = page.current;
      if (!el) return;
      const stopIntro = onIntroSettled((animate) => {
        if (!animate) return;
        const gallery = el.querySelector('[data-testid=gallery]');
        gsap.fromTo(
          gallery,
          { clipPath: 'inset(100% 0% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1.3,
            ease: 'power4.inOut',
            clearProps: 'clipPath',
          },
        );
        gsap.fromTo(
          gallery?.querySelectorAll('img, svg') ?? [],
          { scale: 1.18 },
          { scale: 1, duration: 1.7, ease: 'power3.out', clearProps: 'transform' },
        );
        gsap.fromTo(
          el.querySelectorAll('[data-thumb]'),
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'expo.out',
            stagger: 0.06,
            delay: 0.5,
            clearProps: 'transform,opacity',
          },
        );
        gsap.fromTo(
          el.querySelectorAll('[data-pdp-copy] > *'),
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 1,
            ease: 'expo.out',
            stagger: 0.05,
            delay: 0.15,
            clearProps: 'transform,opacity',
          },
        );
      });
      const steps = el.querySelector('[data-testid=lead-time]');
      gsap.fromTo(
        steps?.querySelector('[data-step-line]') ?? [],
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'power3.inOut',
          duration: 1.1,
          scrollTrigger: { trigger: steps, start: 'top 85%', once: true },
        },
      );
      gsap.fromTo(
        steps?.querySelectorAll('[data-step]') ?? [],
        { opacity: 0, x: -10 },
        {
          opacity: 1,
          x: 0,
          duration: 0.7,
          ease: 'expo.out',
          stagger: 0.18,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: steps, start: 'top 85%', once: true },
        },
      );
      return () => stopIntro?.();
    },
    { scope: page },
  );
  const days = getRegion(regionId).deliveryDays;
  const arrival = useArrival(days);

  /** Adds the piece, or points the shopper at the sizes when none is chosen yet. */
  const add = (from?: HTMLElement) => {
    if (!selection.size) {
      setMissingSize((n) => n + 1);
      const picker = document.querySelector<HTMLElement>('[data-size-picker]');
      picker?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      picker?.querySelector<HTMLElement>('[role=group] button')?.focus({ preventScroll: true });
      return;
    }
    addToBag(product, { colorwayId: selection.colorwayId, size: selection.size }, from);
  };
  const oneSize = product.data.sizes.length === 1;
  // A one-size piece has no size worth repeating on the button.
  const addLabel = !selection.size
    ? t('chooseSize')
    : oneSize
      ? t('addToBag')
      : `${t('addToBag')} · ${sizeLabel(selection.size)}`;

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
  const related = [
    ...others.filter((p) => p.data.categoryId !== product.data.categoryId),
    ...others.filter((p) => p.data.categoryId === product.data.categoryId),
  ].slice(0, 4);
  const recent = recentIds
    .filter((id) => id !== product.id)
    .flatMap((id) => productById.get(id) ?? [])
    .slice(0, 4);

  return (
    <>
      <div
        ref={page}
        className="wrap grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start gap-[clamp(24px,5vw,72px)] pt-[clamp(16px,3vw,32px)] pb-[clamp(40px,6vw,80px)] max-[900px]:grid-cols-1"
      >
        <ProductMedia
          key={selection.colorwayId}
          product={product}
          colorwayId={selection.colorwayId}
          paper={hex ? tint(hex, 18) : undefined}
          changed={selection.colorwayId !== firstColourway}
        />
        <div data-pdp-copy className="grid min-w-0 content-start gap-[22px]">
          <div>
            <h1 className="font-latin text-[clamp(2.2rem,4.4vw,3.6rem)] leading-none tracking-[-0.03em]">
              {text(product.data.name)}
            </h1>
            <p className="label-mono mt-3 text-muted">
              {t('material')} · {text(product.data.material)}
            </p>
          </div>
          <span
            className="text-2xl font-bold tabular-nums [unicode-bidi:plaintext]"
            data-testid="product-price"
          >
            {price(product)}
          </span>
          <p className="max-w-[52ch] text-muted">{text(product.data.description)}</p>
          <VariantPicker
            product={product}
            selection={selection}
            onColorway={setColorwayId}
            onSize={(size) => {
              setSize(size);
              setMissingSize(0);
            }}
            missingSize={missingSize}
            sizeAction={
              oneSize ? null : (
                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className={`${quiet} text-[.85rem] underline`}
                  data-testid="size-guide-open"
                >
                  {footer('sizing')}
                </button>
              )
            }
          />
          <div ref={buy} className="-mt-2 grid gap-3">
            <Button
              variant="primary"
              wide
              onClick={(e) => add(e.currentTarget)}
              data-testid="add-to-bag"
            >
              {addLabel}
            </Button>
            <Link
              href={{ pathname: '/studio', query: { from: product.slug } }}
              className="inline-flex items-center gap-2 justify-self-center py-1 text-[.9rem] font-semibold underline-offset-4 hover:underline"
            >
              {t('customise')}
              <ArrowIcon className="size-4" />
            </Link>
          </div>
          <div className="flex flex-wrap gap-5">
            <button
              type="button"
              aria-pressed={saved}
              onClick={() => toggleWish(product.id)}
              className={cn(
                quiet,
                'aria-pressed:[&_svg]:fill-accent aria-pressed:[&_svg]:stroke-accent',
              )}
              data-testid="save-piece"
            >
              <HeartIcon className="size-5" />
              {saved ? t('saved') : t('save')}
            </button>
            <button type="button" onClick={share} className={quiet} data-testid="share-piece">
              {t('share')}
            </button>
          </div>
          {/* The piece's way to the shopper, with real dates once the browser knows today's. */}
          <ol className="relative grid gap-5 rounded-[18px] bg-sunk p-5" data-testid="lead-time">
            <span
              data-step-line
              aria-hidden="true"
              className="absolute start-[31px] top-8 bottom-8 w-px origin-top bg-coal/20"
            />
            <Step n={1} title={t('orderToday')} />
            <Step
              n={2}
              title={t('made')}
              detail={t('lead', {
                min: formatCount(MAKE_DAYS.min, locale),
                max: formatCount(MAKE_DAYS.max, locale),
              })}
            />
            <Step
              n={3}
              title={
                arrival
                  ? t('arrives', { range: formatDayRange(arrival.from, arrival.to, locale) })
                  : regionName(regionId)
              }
              detail={t('deliveryTo', {
                min: formatCount(days.min, locale),
                max: formatCount(days.max, locale),
                region: regionName(regionId),
              })}
            />
          </ol>
          <p className="text-[.88rem] text-muted">
            <span className="font-semibold text-fg">{footer('pay')}</span>
            {getPaymentMethodsForRegion(regionId).map((m) => ` · ${footer(PAY_LABEL[m.id])}`)}
          </p>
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
      <StickyBuyBar watch={buy} price={price(product)} label={addLabel} onAdd={() => add()} />
      <Dialog
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        aria-labelledby="size-guide-title"
        className="max-w-[min(760px,calc(100vw-32px))]"
      >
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

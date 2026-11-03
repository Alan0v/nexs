'use client';

import { useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { replace, type Edit, type PanelId, type StitchDesign } from '@nexs/stitch';
import { useShop } from '@/components/features/shop/ShopProvider';
import { Button } from '@/components/ui/Button';
import { controlClass } from '@/components/ui/Field';
import { useShopText } from '@/lib/shop/use-shop-text';

type Props = {
  design: StitchDesign;
  panelId: PanelId;
  onCommit: (design: StitchDesign, edit: Edit) => void;
};

/** Swap one yarn for another, on the open panel or on all of them. One undo step. */
export function ReplaceColour({ design, panelId, onCommit }: Props) {
  const t = useTranslations('editor.replace');
  const { yarns, yarnById } = useShop();
  const { text } = useShopText();
  const id = useId();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [scope, setScope] = useState<'panel' | 'all'>('panel');

  const nameOf = (yarnId: string) => {
    const yarn = yarnById.get(yarnId);
    return yarn ? text(yarn.name) : yarnId;
  };
  // Only yarns the design already uses can be replaced.
  const used = design.palette;
  const source = used.includes(from) ? from : (used[0] ?? '');
  const target = yarns.some((y) => y.id === to) ? to : (yarns.find((y) => y.id !== source)?.id ?? '');

  const apply = () => {
    if (!source || !target || source === target) return;
    const result = replace(design, { yarn: source }, { yarn: target }, scope === 'panel' ? panelId : undefined);
    if (result.edit.parts.length) onCommit(result.design, result.edit);
  };

  return (
    <fieldset className="grid gap-3 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-4">
      <legend className="px-2 text-[.85rem] font-bold">{t('title')}</legend>
      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-[.85rem] font-semibold" htmlFor={`${id}-from`}>
          {t('from')}
          <select id={`${id}-from`} value={source} onChange={(e) => setFrom(e.target.value)} className={`${controlClass} py-2`} data-testid="replace-from">
            {used.map((yarnId) => (
              <option key={yarnId} value={yarnId}>
                {nameOf(yarnId)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-[.85rem] font-semibold" htmlFor={`${id}-to`}>
          {t('to')}
          <select id={`${id}-to`} value={target} onChange={(e) => setTo(e.target.value)} className={`${controlClass} py-2`} data-testid="replace-to">
            {yarns.map((yarn) => (
              <option key={yarn.id} value={yarn.id}>
                {text(yarn.name)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="grid gap-1 text-[.85rem] font-semibold" htmlFor={`${id}-scope`}>
        {t('where')}
        <select id={`${id}-scope`} value={scope} onChange={(e) => setScope(e.target.value === 'all' ? 'all' : 'panel')} className={`${controlClass} py-2`} data-testid="replace-scope">
          <option value="panel">{t('panel')}</option>
          <option value="all">{t('all')}</option>
        </select>
      </label>
      <Button variant="stitch" onClick={apply} disabled={!source || !target || source === target} data-testid="replace-apply" className="px-4 py-2.5">
        {t('apply')}
      </Button>
    </fieldset>
  );
}

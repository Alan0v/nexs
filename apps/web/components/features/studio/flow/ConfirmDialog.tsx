'use client';

import { useId } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';

type Props = {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** A yes/no question before something that throws work away. Cancel is the safe, first choice. */
export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, onConfirm, onCancel }: Props) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onCancel} aria-labelledby={titleId} className="max-w-[min(480px,calc(100vw-32px))]">
      <div className="grid gap-4 p-7">
        <h2 id={titleId} className="text-2xl">
          {title}
        </h2>
        <p className="text-muted">{body}</p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button variant="primary" onClick={onCancel} autoFocus>
            {cancelLabel}
          </Button>
          <Button variant="stitch" onClick={onConfirm} data-testid="confirm-yes">
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

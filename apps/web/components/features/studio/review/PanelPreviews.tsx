export type PanelPreview = { id: string; label: string; src: string };

/**
 * Every panel of a design as a picture, in colour. The garment is a drawing, so it keeps its own
 * left-to-right orientation in right-to-left pages.
 */
export function PanelPreviews({ panels }: { panels: readonly PanelPreview[] }) {
  return (
    <ul dir="ltr" className="flex flex-wrap items-end gap-x-6 gap-y-5" data-testid="panel-previews">
      {panels.map((panel) => (
        <li key={panel.id} className="grid justify-items-center gap-2">
          {/* An SVG data address in an image: it is drawn, never inserted as markup. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={panel.src} alt={panel.label} data-panel={panel.id} className="block h-auto max-h-48 w-auto max-w-[min(100%,260px)]" />
          <span className="text-[.85rem] text-muted">{panel.label}</span>
        </li>
      ))}
    </ul>
  );
}

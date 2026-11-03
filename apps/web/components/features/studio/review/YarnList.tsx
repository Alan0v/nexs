export type YarnRow = { id: string; name: string; hex: string; detail?: string };

/** The yarns a design uses: a swatch, the name and, when known, the estimated weight. */
export function YarnList({ rows }: { rows: readonly YarnRow[] }) {
  return (
    <ul className="grid gap-2" data-testid="yarn-list">
      {rows.map((row) => (
        <li key={row.id} data-yarn={row.id} className="flex items-center gap-3">
          <span aria-hidden="true" className="size-5 flex-none rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/.2)]" style={{ backgroundColor: row.hex }} />
          <span className="font-semibold">{row.name}</span>
          {row.detail && <span className="ms-auto text-muted tabular-nums [unicode-bidi:plaintext]">{row.detail}</span>}
        </li>
      ))}
    </ul>
  );
}

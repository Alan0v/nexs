export type MeasurementRow = { key: string; label: string; value: string };

/** Label and value pairs, e.g. the measurements a design was built from. */
export function MeasurementList({ rows }: { rows: readonly MeasurementRow[] }) {
  return (
    <dl className="grid gap-2" data-testid="measurement-list">
      {rows.map((row) => (
        <div key={row.key} className="flex justify-between gap-4">
          <dt className="text-muted">{row.label}</dt>
          <dd className="font-semibold tabular-nums [unicode-bidi:plaintext]">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

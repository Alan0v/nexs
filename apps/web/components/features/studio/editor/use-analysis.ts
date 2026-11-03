import { useEffect, useRef, useState } from 'react';
import { analyze, type StitchDesign } from '@nexs/stitch';

const SETTLE_MS = 300;

/**
 * The design's statistics and warnings, recomputed once edits pause. Analysing walks every panel,
 * so doing it per stroke would make dragging feel heavy; a short delay costs nothing visible.
 */
export function useAnalysis(design: StitchDesign) {
  const [result, setResult] = useState(() => analyze(design));
  const analysed = useRef(design);

  useEffect(() => {
    if (analysed.current === design) return;
    const timer = window.setTimeout(() => {
      analysed.current = design;
      setResult(analyze(design));
    }, SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [design]);

  return result;
}

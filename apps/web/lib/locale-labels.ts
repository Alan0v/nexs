import type { LocaleCode } from '@nexs/config';

/** Compact label for the language button: the code, or the native word where letters read better. */
export function shortLabel(code: LocaleCode) {
  if (code === 'ckb') return 'کوردی';
  return code === 'kmr' ? 'KU' : code.toUpperCase();
}

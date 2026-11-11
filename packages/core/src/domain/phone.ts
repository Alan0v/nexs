import { getRegion, regions, type RegionId } from '@nexs/config';

const E164 = /^\+[1-9]\d{7,14}$/;

/** Arabic-Indic (٠–٩) and Persian/Kurdish (۰–۹) digits to ASCII. */
const toAsciiDigits = (s: string) =>
  s.replace(/[٠-٩۰-۹]/g, (d) => String((d.codePointAt(0)! & 0xf) % 10));

/**
 * Accepts numbers the way people type them (`0750 123 4567`, `00964…`, `964750…`, `+90 532…`,
 * Arabic digits, or copy-pasted `<bdi>` directional marks) and returns E.164, or null.
 */
export function normalizePhone(input: string, region: RegionId): string | null {
  let s = toAsciiDigits(input).replace(/[\s\-().\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  if (!s.startsWith('+')) {
    const { dialCode, nationalDigits } = getRegion(region);
    if (!dialCode) return null;
    const stripped = s.replace(/^0+/, '');
    const hasCountryPrefix =
      stripped.startsWith(dialCode) &&
      (!nationalDigits ||
        (stripped.length - dialCode.length >= nationalDigits.min &&
          stripped.length - dialCode.length <= nationalDigits.max));
    s = hasCountryPrefix ? `+${stripped}` : `+${dialCode}${stripped}`;
  }
  if (!E164.test(s)) return null;
  // Where we know a country's number length, hold the number to it, whichever region was chosen.
  for (const { dialCode, nationalDigits } of regions) {
    if (!dialCode || !nationalDigits || !s.startsWith(`+${dialCode}`)) continue;
    const national = s.length - 1 - dialCode.length;
    if (national < nationalDigits.min || national > nationalDigits.max) return null;
  }
  return s;
}

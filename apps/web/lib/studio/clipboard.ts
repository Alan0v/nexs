/**
 * Puts text on the clipboard. Must be called straight from a click handler: browsers refuse
 * clipboard writes that are not tied to a user gesture, and some refuse them outright (insecure
 * page, permissions policy), which is why callers need a way to say "press Ctrl+C" instead.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

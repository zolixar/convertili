/**
 * Copy text with the async Clipboard API, falling back to execCommand for
 * pages where the API is unavailable or blocked.
 *
 * @param {Document} document
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyToClipboard(document, text) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

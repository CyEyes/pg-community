/**
 * Links built from stored data (vendor website, IT-system URL, policy URL,
 * download links returned by the API).
 *
 * This portal runs React 18, which still lets `href="javascript:..."` run when
 * the link is clicked (React 19 blocks it). Only http(s) URLs and same-site
 * paths are linked; anything else is shown as plain text by the caller.
 */
const LINK_PROTOCOLS = ['http:', 'https:'];

export const safeHref = (value: string | null | undefined): string | undefined => {
  if (!value || !value.trim()) return undefined;
  try {
    // Resolved the way the browser would resolve it: relative paths become
    // same-site http(s), "javascript:" / "data:" keep their own scheme.
    const url = new URL(value.trim(), window.location.origin);
    return LINK_PROTOCOLS.includes(url.protocol) ? value.trim() : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Same rule as the vendor / IT-system schemas on the server: empty -> null,
 * a bare host such as "erp.congty.vn" -> "https://erp.congty.vn", anything that
 * is not then an absolute http(s) URL -> undefined (invalid).
 */
export const normalizeHttpUrl = (value: string | null | undefined): string | null | undefined => {
  if (!value || !value.trim()) return null;
  let v = value.trim();
  if (!v.includes('://') && !v.split('/', 1)[0].includes(':')) v = `https://${v}`;
  try {
    const url = new URL(v);
    return LINK_PROTOCOLS.includes(url.protocol) && url.host && v.length <= 255 ? v : undefined;
  } catch {
    return undefined;
  }
};
